"""Normalize data collected in an isolated staging directory. Fail before writing on any invalid input."""
import calendar
import csv
import hashlib
import html
import json
import re
import sys
from datetime import date, timedelta
from pathlib import Path
from pypdf import PdfReader

DATA = Path(__file__).resolve().parents[1] / 'src' / 'data'
INDEX = 'https://tax.ohio.gov/business/sales-and-use-tax/sales-and-use-tax'
TABLE = 'https://tax.ohio.gov/business/sales-and-use-tax/rate-tables/by-county-'
def check(condition, message):
    if not condition:
        raise ValueError(message)

def read(name, fallback=None):
    path = DATA / (name + '.json')
    return json.loads(path.read_text(encoding='utf-8-sig')) if path.exists() else fallback

def plain(h):
    return ' '.join(html.unescape(re.sub('<[^>]*>', ' ', h)).split())

def parse_rates(page):
    rows = [plain(row) for row in re.findall(r'<tr\b.*?</tr>', page, re.S)]
    data = {}
    for row in rows:
        if row.startswith('State Rate'):
            check('5.75%' in row, 'State rate changed, review the calculation')
            break
        m = re.fullmatch(r'\*?([A-Za-z ]+?)\s*(?:\((COTA|TARTA)\))? \d+ ([\d.]+)% \d+ [\d.]+',row)
        if m:
            county, transit, rate = m.groups()
            key = county.strip() + (' '+transit if transit else '')
            check(key not in data and 5.75 <= float(rate) <= 12, 'Invalid Ohio row')
            data[key] = float(rate)
    else:
        raise ValueError('No state row')
    check(data.keys() == read('ohio').keys(), 'Ohio county or district change needs review')
    for county, cities in [('Delaware','Columbus, Dublin & Westerville'),('Fairfield','Columbus & Reynoldsburg'),('Licking','Reynoldsburg'),('Union','Dublin'),('Wood','Rossford')]:
        check(any(r.startswith(county+' - ') and cities in r for r in rows), 'Verify transit rules for '+county)
    return data

def quarters(folder, today):
    notice=plain((folder/'oh.txt').read_text(encoding='utf-8'))
    records=read('periods',[])
    current=date(today.year, 1+3*((today.month-1)//3), 1)
    for step in range(2):
        year, month=current.year,current.month
        end=date(year,month+2,calendar.monthrange(year,month+2)[1])
        key=f'q{(month+2)//3}-{year}'
        file=folder/(key+'.txt')
        statement='There were no sales and use tax county rate changes effective '+current.strftime('%B 1, %Y')
        if file.exists():
            content=file.read_text(encoding='utf-8')
            check('by-county-'+key in content and current.strftime('%B 1, %Y') in content,'Wrong quarter')
            rates=parse_rates(content)
            url=TABLE+key
            basis=url
        elif statement in notice:
            prev=next((p for p in records if p['through']==str(current-timedelta(days=1))), None)
            check(prev, 'Cannot carry forward without a preceding quarter')
            rates=prev['rates']
            url=INDEX
            basis=prev["basis"]
        elif step:
            break
        else:
            raise ValueError('No official table or explicit no-change notice for '+key)
        previous=next((p for p in records if p['from']==str(current)),None)
        check(max(abs(rates[k]-v) for k,v in read('ohio').items())<=2,'Large change relative to the baseline')
        if previous:
            check(max(abs(rates[k]-v) for k,v in previous['rates'].items())<=1,'Large rate change needs review')
            records.remove(previous)
        records.append(dict(rates=rates,url=url,basis=basis,**{'from':str(current),'through':str(end)}))
        current=end+timedelta(days=1)
    return sorted(records,key=lambda p:p['from'])

def zip_areas(file):
    areas={}
    counties=set(read('ohio'))
    with file.open(encoding='utf-8-sig') as source:
        for row in csv.DictReader(source,delimiter='|'):
            code=row['GEOID_ZCTA5_20']
            if not code or int(row['AREALAND_PART'])==0: continue
            if not row['GEOID_COUNTY_20'].startswith('39'): continue
            county=row['NAMELSAD_COUNTY_20'].removesuffix(' County')
            check(county in counties and re.fullmatch('[0-9]{5}',code),'Unexpected census entry')
            areas.setdefault(code,set()).add(county)
    check(1000<len(areas)<1800 and len(set.union(*areas.values()))==88,'Incomplete Census data')
    return {k:sorted(v) for k,v in sorted(areas.items())}

def route_table(page,route):
    check('rel="canonical" href="https://www.boatshippingcostcalculator.org/shipping/from-'+route+'/"' in page,'Unexpected canonical for '+route)
    match=re.search(r'About ([0-9,]+) road miles',plain(page))
    check(match,'Missing mileage for '+route)
    miles=int(match[1].replace(',',''))
    tables=[x for x in re.findall(r'<table\b.*?</table>',page,re.S) if '18 ft bass / fishing boat' in x]
    check(len(tables)==1 and 1<=miles<=6000,'Invalid distance or table for '+route)
    rows=re.findall(r'<tr\b.*?</tr>',tables[0],re.S)
    check(len(rows)==5 and 'Boat Oct–Mar Apr–Sep (peak)' in plain(rows[0]),'Season columns changed')
    prices=[]
    for header,row in zip(['18 ft bass / fishing boat 7.5 ft','24 ft center console 8.5 ft','30 ft sailboat (mast down) 10.5 ft','40 ft cabin cruiser 13.5 ft'],rows[1:]):
        check(plain(row).startswith(header),'Profile mismatch for '+route)
        cells=re.findall(r'<td[^>]*>(.*?)</td>',row,re.S)
        check(len(cells)==2,'Missing seasonal prices')
        for cell in cells:
            m=re.fullmatch(r'\$([\d,]+) – \$([\d,]+)',plain(cell))
            check(m,'Missing range for '+route)
            lo,hi=[int(n.replace(',','')) for n in m.groups()]
            check(0<lo<hi<=150000,'Bad freight range')
            prices.extend([lo,hi])
    return dict(route=route,miles=miles,prices=prices)

def boats(folder):
    slugs=(folder/'routes.txt').read_text(encoding='utf-8-sig').splitlines()
    check(210<=len(set(slugs))==len(slugs)<=600,'Unexpected boat route count')
    old={r['route']:r for r in read('boats')}
    check(set(old).issubset(slugs),'Published route removed')
    result=[]
    for slug in sorted(slugs):
        check(re.fullmatch('[a-z-]+-to-[a-z-]+',slug),'Bad route slug')
        row=route_table((folder/(slug+'.html')).read_text(encoding='utf-8'),slug)
        if slug in old:
            before=old[slug]
            check(abs(row['miles']/before['miles']-1)<.1 and all(abs(a/b-1)<.35 for a,b in zip(row['prices'],before['prices'])),'Review price shift for '+slug)
        result.append(row)
    return result

def metro_snapshot(page,today):
    entries={}
    for name,price in re.findall(r'<span>([^<>]+) \(\$(\d+)/sqft\)</span>',page):
        check(entries.setdefault(name,int(price))==int(price),'Conflicting metro data')
    old=read('metros')
    check(entries.keys()==old.keys() and all(0.65<v/old[k]<1.35 for k,v in entries.items()),'Review metro changes')
    stamp=re.search(r'tracked US metros · ([A-Za-z]+) (\d{4}) data',page)
    check(stamp,'Missing metro snapshot date')
    period=date(int(stamp[2]),list(calendar.month_name).index(stamp[1]),1)
    check(str(period)[:7]>=read('freshness',{'metroMonth':'2026-11'})['metroMonth'] and 0<=(today-period).days<=100,'Metro period out of range')
    return entries,str(period)[:7]

def payroll(folder):
    def pdf(name,pages):
        reader=PdfReader(folder/(name+'.pdf'))
        return ' '.join(' '.join(reader.pages[i].extract_text() for i in pages).split()).replace('’',"'")
    ky=pdf('ky',[0])
    md=pdf('md',[0,2,3])
    deduction=int(re.search(r'2026 Kentucky Standard Deduction: \$([\d,]+)',ky)[1].replace(',',''))
    rate=float(re.search(r'2026 Kentucky Tax Rate: ([\d.]+)%',ky)[1])
    check(2000<deduction<6000 and 1<rate<6 and 'Local Income Tax Withholding Rates for 2026' in md,'Unexpected payroll source')
    flat={}
    pattern=r"([A-Z][A-Za-z.' ]*? (?:County|City)) (\d\d) (\d\.\d\d)\b"
    def capture(m):
        name=m[1].removesuffix(' County') if m[1]!='Baltimore County' else m[1]
        check(1<=float(m[3])<=4,'Unexpected local rate')
        flat[name]=float(m[3])
        return m[1]+' '+m[2]+' RATE'
    static=re.sub(pattern,capture,md)
    check(len(flat)==22,'Missing Maryland counties')
    static+=re.sub(r'(2026 Kentucky (?:Tax Rate|Standard Deduction): )\$?[\d,.]+',r'\1VALUE',ky)
    digest=hashlib.sha256(static.encode()).hexdigest()
    old=read('payroll')
    if old:
        check(digest==old['structure'] and flat.keys()==old['mdFlat'].keys(),'Review payroll rule change before updating')
    return dict(year=2026,kyDeduction=deduction,kyRate=rate,mdFlat=flat,structure=digest)

def main(folder,today):
    periods=quarters(folder,today)
    areas=zip_areas(folder/'zip.txt')
    routes=boats(folder)
    metros,month=metro_snapshot((folder/'metro.txt').read_text(encoding='utf-8'),today)
    pay=payroll(folder)
    end=today+timedelta(days=21)
    metadata=dict(checked=str(today),boatThrough=str(end),metroMonth=month,metroThrough=str(min(end,date.fromisoformat(month+'-01')+timedelta(days=100))))
    for name,obj in dict(periods=periods,zips=areas,boats=routes,metros=metros,payroll=pay,freshness=metadata).items():
        (DATA/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Verified',len(routes),'routes,',len(areas),'Ohio ZIP areas,',len(metros),'metros, Ohio through',periods[-1]['through'])

if __name__=='__main__':
    main(Path(sys.argv[1]), date.today())
