# ENG-943 — Airport search SMT canary vs ak

**Ran:** 2026-11-27T10:46:59.083Z
**Partner:** `smt` (Web Dev smt guest) · tier `10997401`
**Canary:** `https://canary-api.travelvip.ai`
**AK:** `https://ak-api.travelvip.ai`

## Score

| PASS | BUG | DIFF | NOT_TESTED |
|-----:|----:|-----:|-----------:|
| 41 | 3 | 28 | 0 |

### By kind

| Kind | PASS | BUG | DIFF | NT |
|------|-----:|----:|-----:|---:|
| positive | 31 | 2 | 17 | 0 |
| negative | 6 | 1 | 1 | 0 |
| boundary | 2 | 0 | 10 | 0 |
| edge | 2 | 0 | 0 | 0 |

## BUGs

- **#27** [TRIPTYPE] {"airport":"BOM","tripType":"domestic"} — canary HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#28** [TRIPTYPE] {"airport":"LHR","tripType":"domestic"} — canary HTTP 200 n=4 total=4 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | ak HTTP 200 n=0 total=- top=(none) | CODE_OR_TOTAL_DIFF
- **#56** [PICKER] SMT lounge q=mumbay — canary HTTP 200 n=0 total=0 top=(none) | ak HTTP 200 n=0 total=0 top=(none) | match

## DIFFs (canary ≠ ak)

- **#1** [AUTH] SMT guest auth + airport=BOM — canary HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#2** [FLIGHT] q=DEL — canary HTTP 200 n=13 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | ak HTTP 200 n=12 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | CODE_OR_TOTAL_DIFF
- **#3** [FLIGHT] q=BOM — canary HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#9** [FLIGHT] q=mumbai — canary HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=7 total=7 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#10** [FLIGHT] q=new delhi — canary HTTP 200 n=4 total=4 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | ak HTTP 200 n=12 total=549 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | CODE_OR_TOTAL_DIFF
- **#11** [FLIGHT] q=goa — canary HTTP 200 n=4 total=4 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | ak HTTP 200 n=5 total=5 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | CODE_OR_TOTAL_DIFF
- **#12** [FLIGHT] q=london — canary HTTP 200 n=13 total=14 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | ak HTTP 200 n=12 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | CODE_OR_TOTAL_DIFF
- **#13** [FLIGHT] q=paris — canary HTTP 200 n=10 total=10 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | ak HTTP 200 n=12 total=24 top=ORY:Paris | XJY:Palaiseau | JEV:Courcouronnes | JDP:Issy-les-Moulineaux | CODE_OR_TOTAL_DIFF
- **#14** [FLIGHT] q=new york — canary HTTP 200 n=13 total=69 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | ak HTTP 200 n=13 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | FDK:Frederick | CODE_OR_TOTAL_DIFF
- **#17** [TYPO] typo mumbay — canary HTTP 200 n=13 total=13 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=12 total=13 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#18** [TYPO] typo chenai — canary HTTP 200 n=10 total=10 top=MAA:Chennai | TIR:Tirupati | PNY:Puducherry | CDP:kadapa | ak HTTP 200 n=10 total=10 top=MAA:Chennai | TIR:Tirupati | PNY:Puducherry | CDP:kadapa | CODE_OR_TOTAL_DIFF
- **#23** [TYPO] typo londn — canary HTTP 200 n=13 total=20 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | ak HTTP 200 n=11 total=20 top=LGW:London | BQH:London | LHR:London | FAB:Farnborough | CODE_OR_TOTAL_DIFF
- **#24** [TYPO] typo dubaii — canary HTTP 200 n=11 total=11 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | ak HTTP 200 n=13 total=13 top=DUB:Dublin | KKY:Kilkenny | WEX:Castlebridge | WAT:Waterford | CODE_OR_TOTAL_DIFF
- **#31** [TRIPTYPE] {"airport":"del","tripType":"international","perpage":20} — canary HTTP 200 n=23 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | ak HTTP 200 n=22 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | CODE_OR_TOTAL_DIFF
- **#32** [JUNK] junk airport="!@#$" — canary HTTP 200 n=13 total=10514 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | ak HTTP 200 n=13 total=10515 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | CODE_OR_TOTAL_DIFF
- **#39** [PAGE] paging del — overlap=[] totals=65→62→62 p0=DEL,DXN,HRH,HSS,AGP,LIS,FUE,BJX akP0=DEL,DXN,HRH,HSS,BJX,AGP,FUE,AGT
- **#40** [PAGE] paging mumb — overlap=[] totals=23→20→20 p0=BOM,NMI,PNQ,NMB,MCB,FUM,AUV,MOA akP0=BOM,NMI,PNQ,NMB,FUM,AUV,MCB
- **#41** [PAGE] paging lon — overlap=[] totals=61→58→58 p0=LHR,NHT,FAB,LCY,LGW,STN,KWE,LTN akP0=LON,LCY,NHT,BQH,LGW,LHR,STN,LTN
- **#42** [PARTNER_SMT] SMT India-first on airport=a — indiaFirst=true topCountries=India|India|India|India|India|India|India|India codes=DEL,DXN,HRH,HSS,BOM,BLR,MAA,HYD
- **#43** [DETAILS] DEL details+tag under SMT — fields={"code":"DEL","city":"New Delhi","label":"DEL - New Delhi","address":"New Delhi, India","preOrderEnabled":1,"tag":null} akTag=null akPre=null
- **#44** [DETAILS] BOM details+tag under SMT — fields={"code":"BOM","city":"Mumbai","label":"BOM - Mumbai","address":"Mumbai, India","preOrderEnabled":1,"tag":null} akTag=null akPre=null
- **#62** [PARITY] SMT parity q=BOM — canary HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#63** [PARITY] SMT parity q=DEL — canary HTTP 200 n=13 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | ak HTTP 200 n=12 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | CODE_OR_TOTAL_DIFF
- **#64** [PARITY] SMT parity q=SIN — canary HTTP 200 n=13 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | ak HTTP 200 n=13 total=31 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | CODE_OR_TOTAL_DIFF
- **#66** [PARITY] SMT parity q=SEA — canary HTTP 200 n=13 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | ak HTTP 200 n=13 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | CODE_OR_TOTAL_DIFF
- **#67** [PARITY] SMT parity q=mumbai — canary HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | ak HTTP 200 n=7 total=7 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | CODE_OR_TOTAL_DIFF
- **#68** [PARITY] SMT parity q=hyderabad — canary HTTP 200 n=5 total=5 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | ak HTTP 200 n=6 total=6 top=HDD:Hyderabad | BDN:Badin | MPD:Mirpur Khas | WNS:Nawabshah | CODE_OR_TOTAL_DIFF
- **#70** [PARITY] SMT parity q=seattle — canary HTTP 200 n=6 total=6 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | ak HTTP 200 n=13 total=13 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | CODE_OR_TOTAL_DIFF

JSON: `travel-apis\flight\reports\eng943-airport-search-smt-canary-vs-ak-2026-11-27.json`