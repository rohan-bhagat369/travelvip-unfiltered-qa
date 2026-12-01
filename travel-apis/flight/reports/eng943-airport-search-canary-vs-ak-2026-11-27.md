# ENG-943 — Airport search canary vs ak

**Ran:** 2026-11-27T10:31:48.536Z
**Canary (new):** `https://canary-api.travelvip.ai`
**AK (current):** `https://ak-api.travelvip.ai`
**Creds:** api-staging partner `vgm` tier `10546901`
**APIs:** `/v1/flights/airports` · `/v1/airports/search`

## Score

| PASS | BUG | DIFF | NOT_TESTED |
|-----:|----:|-----:|-----------:|
| 140 | 12 | 0 | 4 |

### By kind

| Kind | PASS | BUG | DIFF | NOT_TESTED |
|------|-----:|----:|-----:|-----------:|
| positive | 52 | 11 | 0 | 1 |
| boundary | 42 | 1 | 0 | 0 |
| negative | 26 | 0 | 0 | 0 |
| edge | 20 | 0 | 0 | 3 |

### By section

| Section | PASS | BUG | DIFF | NOT_TESTED |
|---------|-----:|----:|-----:|-----------:|
| FLIGHT_CODE | 6 | 0 | 0 | 0 |
| FLIGHT_NAME | 3 | 0 | 0 | 0 |
| FLIGHT_CITY | 5 | 2 | 0 | 0 |
| FLIGHT_NORMALIZE | 2 | 1 | 0 | 0 |
| FLIGHT_TYPO | 9 | 1 | 0 | 0 |
| FLIGHT_NEARBY | 5 | 0 | 0 | 0 |
| FLIGHT_PAGE | 3 | 1 | 0 | 0 |
| FLIGHT_TRIPTYPE | 20 | 0 | 0 | 0 |
| FLIGHT_JUNK | 20 | 0 | 0 | 0 |
| PICKER | 29 | 1 | 0 | 0 |
| DETAILS | 4 | 6 | 0 | 1 |
| KNOWN | 2 | 0 | 0 | 0 |
| PARTNER | 5 | 0 | 0 | 1 |
| BROWSE | 0 | 0 | 0 | 1 |
| E2E | 0 | 0 | 0 | 1 |
| PARITY | 27 | 0 | 0 | 0 |

## BUGs

- **#14** [FLIGHT_CITY/positive] city/country "london" — canary HTTP 200 n=12 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | ak HTTP 200 n=12 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | codes_match
- **#16** [FLIGHT_CITY/positive] city/country "new york" — canary HTTP 200 n=13 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | FDK:Frederick | ak HTTP 200 n=13 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | FDK:Frederick | codes_match
- **#17** [FLIGHT_NORMALIZE/positive] "mumbai airport" same results as "mumbai" — canarySame=false akSame=false mumbai=BOM,NMI,PNQ,NMB,SIM,BMB,FLZ mumbai_airport=BOM,NMI,PNQ,NMB,DEL,MAA,BLR,HYD,GOI,COK,CCU,BKK
- **#27** [FLIGHT_TYPO/positive] typo "dubaii" → DXB — canary HTTP 200 n=13 total=13 top=DUB:Dublin | KKY:Kilkenny | WEX:Castlebridge | WAT:Waterford | ak HTTP 200 n=13 total=13 top=DUB:Dublin | KKY:Kilkenny | WEX:Castlebridge | WAT:Waterford | codes_match
- **#35** [FLIGHT_PAGE/boundary] paging pages 0-3 airport=del perpage=5 — httpOk=true overlap=[{"pages":"0/1","codes":["DXN"]}] uniq=22/23 totals=66→63→63→63 akP0=DEL,DXN,HRH,HSS,BJX,AGP,FUE,AGT
- **#90** [PICKER/positive] picker type=lounge q=mumbay → BOM — canary HTTP 200 n=0 total=0 top=(none) | ak HTTP 200 n=0 total=0 top=(none) | codes_match
- **#109** [DETAILS/positive] DEL code-city / address / preOrder(expected yes) / tag — fields={"code":"DEL","city":"New Delhi","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true
- **#110** [DETAILS/positive] BOM code-city / address / preOrder(expected yes) / tag — fields={"code":"BOM","city":"Mumbai","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true
- **#111** [DETAILS/positive] BLR code-city / address / preOrder(expected yes) / tag — fields={"code":"BLR","city":"Bengaluru","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true
- **#112** [DETAILS/positive] CCU code-city / address / preOrder(expected no) / tag — fields={"code":"CCU","city":"Kolkata","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true
- **#113** [DETAILS/positive] MAA code-city / address / preOrder(expected no) / tag — fields={"code":"MAA","city":"Chennai","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true
- **#114** [DETAILS/positive] PNQ code-city / address / preOrder(expected no) / tag — fields={"code":"PNQ","city":"Pune","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true

## DIFFs (canary ≠ ak)

- none

## Full table

| # | Section | Kind | Rule | Status | Actual |
|---|---------|------|------|--------|--------|
| 1 | FLIGHT_CODE | positive | airport code DEL → DEL | **PASS** | canary HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 2 | FLIGHT_CODE | positive | airport code BOM → BOM | **PASS** | canary HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 3 | FLIGHT_CODE | positive | airport code PNQ → PNQ | **PASS** | canary HTTP 200 n=4 total=4 top=PNQ:Pune \| SDW:Sindhudurg \| NMI:Navi Mumbai \| BOM:Mumbai \| ak HTTP 200 n=4 total=4 top=PNQ:Pune \| SDW:Sindhudurg \| NMI:Navi Mumbai \| BOM:Mumb |
| 4 | FLIGHT_CODE | positive | airport code LHR → LHR | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 5 | FLIGHT_CODE | positive | airport code del → DEL | **PASS** | canary HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 6 | FLIGHT_CODE | positive | airport code bom → BOM | **PASS** | canary HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 7 | FLIGHT_NAME | positive | airport name "heathrow" → LHR | **PASS** | canary HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 8 | FLIGHT_NAME | positive | airport name "kempegowda" → BLR | **PASS** | canary HTTP 200 n=4 total=4 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| ak HTTP 200 n=4 total=4 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| code |
| 9 | FLIGHT_NAME | positive | airport name "changi" → SIN | **PASS** | canary HTTP 200 n=8 total=8 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| TGA:Singapore \| ak HTTP 200 n=8 total=8 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| T |
| 10 | FLIGHT_CITY | positive | city/country "mumbai" | **PASS** | canary HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| code |
| 11 | FLIGHT_CITY | positive | city/country "new delhi" | **PASS** | canary HTTP 200 n=12 total=549 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=549 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \ |
| 12 | FLIGHT_CITY | positive | city/country "goa" | **PASS** | canary HTTP 200 n=5 total=5 top=GOI:Dabolim \| GOX:Mopa \| IXG:Belagavi \| HBX:Hubli \| ak HTTP 200 n=5 total=5 top=GOI:Dabolim \| GOX:Mopa \| IXG:Belagavi \| HBX:Hubli \| codes_ma |
| 13 | FLIGHT_CITY | positive | city/country "india" | **PASS** | canary HTTP 200 n=13 total=183 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=13 total=183 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \ |
| 14 | FLIGHT_CITY | positive | city/country "london" | **BUG** | canary HTTP 200 n=12 total=22 top=YXU:London \| XDQ:London \| XIB:Ingersoll \| YQS:St. Thomas \| ak HTTP 200 n=12 total=22 top=YXU:London \| XDQ:London \| XIB:Ingersoll \| YQS:St.  |
| 15 | FLIGHT_CITY | positive | city/country "paris" | **PASS** | canary HTTP 200 n=12 total=24 top=ORY:Paris \| XJY:Palaiseau \| JEV:Courcouronnes \| JDP:Issy-les-Moulineaux \| ak HTTP 200 n=12 total=24 top=ORY:Paris \| XJY:Palaiseau \| JEV:Cour |
| 16 | FLIGHT_CITY | positive | city/country "new york" | **BUG** | canary HTTP 200 n=13 total=572 top=THV:Thomasville \| MDT:Harrisburg \| LNS:Lancaster \| FDK:Frederick \| ak HTTP 200 n=13 total=572 top=THV:Thomasville \| MDT:Harrisburg \| LNS:La |
| 17 | FLIGHT_NORMALIZE | positive | "mumbai airport" same results as "mumbai" | **BUG** | canarySame=false akSame=false mumbai=BOM,NMI,PNQ,NMB,SIM,BMB,FLZ mumbai_airport=BOM,NMI,PNQ,NMB,DEL,MAA,BLR,HYD,GOI,COK,CCU,BKK |
| 18 | FLIGHT_NORMALIZE | positive | "MUMBAI," same results as "mumbai" | **PASS** | canarySame=true mumbai=BOM,NMI,PNQ,NMB,SIM,BMB,FLZ MUMBAI,=BOM,NMI,PNQ,NMB,SIM,BMB,FLZ |
| 19 | FLIGHT_NORMALIZE | boundary | case variants mumbai / Mumbai / MUMBAI same | **PASS** | same=true tops=BOM,NMI,PNQ,NMB / BOM,NMI,PNQ,NMB / BOM,NMI,PNQ,NMB |
| 20 | FLIGHT_TYPO | positive | typo "mumbay" → BOM | **PASS** | canary HTTP 200 n=12 total=13 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=12 total=13 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 21 | FLIGHT_TYPO | positive | typo "chenai" → MAA | **PASS** | canary HTTP 200 n=10 total=10 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP:kadapa \| ak HTTP 200 n=10 total=10 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP: |
| 22 | FLIGHT_TYPO | positive | typo "hyderbad" → HYD | **PASS** | canary HTTP 200 n=5 total=5 top=HYD:Hyderabad \| BPM:Hyderabad \| IXX:Bidar \| GBI:Kalaburagi \| ak HTTP 200 n=5 total=5 top=HYD:Hyderabad \| BPM:Hyderabad \| IXX:Bidar \| GBI:Kala |
| 23 | FLIGHT_TYPO | positive | typo "kolkatta" → CCU | **PASS** | canary HTTP 200 n=4 total=4 top=CCU:Kolkata \| RDP:Durgapur \| IXW:Jamshedpur \| DGH:Deogarh \| ak HTTP 200 n=4 total=4 top=CCU:Kolkata \| RDP:Durgapur \| IXW:Jamshedpur \| DGH:Deo |
| 24 | FLIGHT_TYPO | positive | typo "ahmedabd" → AMD | **PASS** | canary HTTP 200 n=4 total=4 top=AMD:Ahmedabad \| BDQ:Vadodara \| BHU:Bhavnagar \| HSR:Rajkot \| ak HTTP 200 n=4 total=4 top=AMD:Ahmedabad \| BDQ:Vadodara \| BHU:Bhavnagar \| HSR:Ra |
| 25 | FLIGHT_TYPO | positive | typo "singapor" → SIN | **PASS** | canary HTTP 200 n=4 total=4 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| TGA:Singapore \| ak HTTP 200 n=4 total=4 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| T |
| 26 | FLIGHT_TYPO | positive | typo "londn" → LHR\|LGW\|LON\|STN\|LTN | **PASS** | canary HTTP 200 n=11 total=20 top=LGW:London \| BQH:London \| LHR:London \| FAB:Farnborough \| ak HTTP 200 n=11 total=20 top=LGW:London \| BQH:London \| LHR:London \| FAB:Farnborou |
| 27 | FLIGHT_TYPO | positive | typo "dubaii" → DXB | **BUG** | canary HTTP 200 n=13 total=13 top=DUB:Dublin \| KKY:Kilkenny \| WEX:Castlebridge \| WAT:Waterford \| ak HTTP 200 n=13 total=13 top=DUB:Dublin \| KKY:Kilkenny \| WEX:Castlebridge \| |
| 28 | FLIGHT_TYPO | positive | typo "bangkk" → BKK\|DMK | **PASS** | canary HTTP 200 n=9 total=9 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| PYX:Pattaya \| ak HTTP 200 n=9 total=9 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| |
| 29 | FLIGHT_TYPO | positive | typo "heathrw" → LHR | **PASS** | canary HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 30 | FLIGHT_NEARBY | positive | nearby after top for "BOM" | **PASS** | canary HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 31 | FLIGHT_NEARBY | positive | nearby after top for "DEL" | **PASS** | canary HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 32 | FLIGHT_NEARBY | positive | nearby after top for "LHR" | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 33 | FLIGHT_NEARBY | positive | nearby after top for "mumbai" | **PASS** | canary HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| up t |
| 34 | FLIGHT_NEARBY | positive | nearby after top for "heathrow" | **PASS** | canary HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=5 total=5 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 35 | FLIGHT_PAGE | boundary | paging pages 0-3 airport=del perpage=5 | **BUG** | httpOk=true overlap=[{"pages":"0/1","codes":["DXN"]}] uniq=22/23 totals=66→63→63→63 akP0=DEL,DXN,HRH,HSS,BJX,AGP,FUE,AGT |
| 36 | FLIGHT_PAGE | boundary | paging pages 0-3 airport=mumb perpage=5 | **PASS** | httpOk=true overlap=[] uniq=22/22 totals=23→21→21→21 akP0=BOM,NMI,PNQ,NMB,FUM,AUV,MCB |
| 37 | FLIGHT_PAGE | boundary | paging pages 0-3 airport=lon perpage=5 | **PASS** | httpOk=true overlap=[] uniq=22/23 totals=62→59→59→59 akP0=LON,LCY,NHT,BQH,LGW,LHR,STN,LTN |
| 38 | FLIGHT_PAGE | boundary | paging pages 0-3 airport=a perpage=5 | **PASS** | httpOk=true overlap=[] uniq=23/23 totals=9394→9391→9391→9391 akP0=DEL,DXN,HRH,HSS,BOM,BLR,MAA,HYD |
| 39 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"BOM","tripType":"domestic"} | **PASS** | canary HTTP 200 n=4 total=4 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=4 total=4 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| code |
| 40 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"DEL","tripType":"domestic"} | **PASS** | canary HTTP 200 n=4 total=4 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=4 total=4 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| code |
| 41 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"mumbai","tripType":"domestic"} | **PASS** | canary HTTP 200 n=4 total=4 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=4 total=4 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| code |
| 42 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"LHR","tripType":"international"} | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 43 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"DXB","tripType":"international"} | **PASS** | canary HTTP 200 n=4 total=4 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| ak HTTP 200 n=4 total=4 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| codes_match |
| 44 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"del","tripType":"international","perpage":20} | **PASS** | canary HTTP 200 n=22 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=22 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 45 | FLIGHT_TRIPTYPE | positive | tripType {"airport":"LHR"} | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 46 | FLIGHT_TRIPTYPE | negative | domestic hides LHR | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| codes_match |
| 47 | FLIGHT_TRIPTYPE | negative | domestic hides DXB | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| codes_match |
| 48 | FLIGHT_TRIPTYPE | negative | domestic hides SIN | **PASS** | canary HTTP 200 n=7 total=7 top=LKO:Lucknow \| KNU:Kanpur \| AYJ:Ayodhya \| VSV:Shravasti \| ak HTTP 200 n=7 total=7 top=LKO:Lucknow \| KNU:Kanpur \| AYJ:Ayodhya \| VSV:Shravasti \ |
| 49 | FLIGHT_TRIPTYPE | negative | domestic hides CDG | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| codes_match |
| 50 | FLIGHT_TRIPTYPE | edge | tripType=<script> | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 51 | FLIGHT_TRIPTYPE | edge | tripType=!@#$ | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 52 | FLIGHT_TRIPTYPE | edge | tripType empty | **PASS** | canary HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 53 | FLIGHT_TRIPTYPE | edge | tripType=GARBAGE | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 54 | FLIGHT_TRIPTYPE | edge | tripType=true | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 55 | FLIGHT_TRIPTYPE | edge | tripType trailing comma | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 56 | FLIGHT_TRIPTYPE | edge | tripType=DOMESTIC case | **PASS** | canary HTTP 200 n=4 total=4 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=4 total=4 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| code |
| 57 | FLIGHT_TRIPTYPE | edge | tripType=International case | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 58 | FLIGHT_TRIPTYPE | edge | airport=<script> + domestic | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| codes_match |
| 59 | FLIGHT_JUNK | negative | special !@#$ | **PASS** | canary HTTP 200 n=13 total=10515 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=13 total=10515 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:His |
| 60 | FLIGHT_JUNK | negative | HTML <script> | **PASS** | canary HTTP 200 n=8 total=8 top=EVA:Evadale \| BPT:Beaumont \| LCH:Lake Charles \| CWF:Lake Charles \| ak HTTP 200 n=8 total=8 top=EVA:Evadale \| BPT:Beaumont \| LCH:Lake Charles \ |
| 61 | FLIGHT_JUNK | negative | HTML img xss | **PASS** | canary HTTP 200 n=5 total=5 top=XS1:London \| LHR:London \| NHT:London \| FAB:Farnborough \| ak HTTP 200 n=5 total=5 top=XS1:London \| LHR:London \| NHT:London \| FAB:Farnborough \ |
| 62 | FLIGHT_JUNK | negative | sql injection-ish | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 63 | FLIGHT_JUNK | negative | path traversal | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 64 | FLIGHT_JUNK | negative | empty string | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 65 | FLIGHT_JUNK | negative | spaces only | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 66 | FLIGHT_JUNK | negative | whitespace tab/newline | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 67 | FLIGHT_JUNK | negative | semicolons | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 68 | FLIGHT_JUNK | negative | 200-char | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 69 | FLIGHT_JUNK | negative | 500-char | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 70 | FLIGHT_JUNK | negative | 2000-char | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 71 | FLIGHT_JUNK | negative | unicode CJK | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 72 | FLIGHT_JUNK | negative | unicode Devanagari mumbai | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 73 | FLIGHT_JUNK | negative | emoji | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 74 | FLIGHT_JUNK | negative | literal null | **PASS** | canary HTTP 200 n=11 total=26 top=NLL:Nullagine \| CKW:Nullagine \| GBW:Nullagine \| HLL:Hillside \| ak HTTP 200 n=11 total=26 top=NLL:Nullagine \| CKW:Nullagine \| GBW:Nullagine \ |
| 75 | FLIGHT_JUNK | negative | literal undefined | **PASS** | canary HTTP 200 n=0 total=- top=(none) \| ak HTTP 200 n=0 total=- top=(none) \| junk must not break (never 500) \| codes_match |
| 76 | FLIGHT_JUNK | negative | null-byte-ish percent | **PASS** | canary HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| junk |
| 77 | FLIGHT_JUNK | negative | BOM with null char | **PASS** | canary HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 78 | FLIGHT_JUNK | edge | missing airport param | **PASS** | canary HTTP 400 n=0 total=- top=(none) \| ak HTTP 400 n=0 total=- top=(none) \| codes_match |
| 79 | PICKER | positive | type=lounge code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 80 | PICKER | positive | type=fasttrack code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 81 | PICKER | positive | type=dutyfree code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 82 | PICKER | positive | type=meetngreet code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 83 | PICKER | positive | type=porter code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 84 | PICKER | positive | type=airportcompanion code search BOM first | **PASS** | canary HTTP 200 BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 85 | PICKER | edge | resolve type alias for meetngreet | **PASS** | working type=meetngreet |
| 86 | PICKER | edge | resolve type alias for airportcompanion | **PASS** | working type=airportcompanion |
| 87 | PICKER | edge | resolve type alias for dutyfree | **PASS** | working type=dutyfree |
| 88 | PICKER | edge | resolve type alias for fasttrack | **PASS** | working type=fasttrack |
| 89 | PICKER | positive | picker type=lounge q=mumbai → BOM | **PASS** | canary HTTP 200 n=2 total=2 top=BOM:Mumbai \| PNQ:Pune \| ak HTTP 200 n=2 total=2 top=BOM:Mumbai \| PNQ:Pune \| codes_match |
| 90 | PICKER | positive | picker type=lounge q=mumbay → BOM | **BUG** | canary HTTP 200 n=0 total=0 top=(none) \| ak HTTP 200 n=0 total=0 top=(none) \| codes_match |
| 91 | PICKER | positive | picker type=lounge q=london → LHR\|LGW\|STN\|LTN\|LCY | **PASS** | canary HTTP 200 n=9 total=9 top=YXU:London \| LCY:London \| LGW:London \| LHR:London \| ak HTTP 200 n=9 total=9 top=YXU:London \| LCY:London \| LGW:London \| LHR:London \| codes_ma |
| 92 | PICKER | positive | picker type=lounge q=dubai → DXB | **PASS** | canary HTTP 200 n=4 total=4 top=DXB:Dubai \| DWC:Dubai \| SHJ:Sharjah \| RKT:Ras Al Khaimah \| ak HTTP 200 n=4 total=4 top=DXB:Dubai \| DWC:Dubai \| SHJ:Sharjah \| RKT:Ras Al Khaim |
| 93 | PICKER | positive | picker type=fasttrack q=BOM → BOM | **PASS** | canary HTTP 200 n=5 total=5 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| ak HTTP 200 n=5 total=5 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop \| co |
| 94 | PICKER | positive | picker type=fasttrack q=PNQ → PNQ | **PASS** | canary HTTP 200 n=3 total=3 top=PNQ:Pune \| SAG:Shirdi \| BOM:Mumbai \| ak HTTP 200 n=3 total=3 top=PNQ:Pune \| SAG:Shirdi \| BOM:Mumbai \| codes_match |
| 95 | PICKER | positive | type=lounge every row has airportCode | **PASS** | http=200 n=20 missingCodes=0 vsAk=true |
| 96 | PICKER | positive | type=fasttrack every row has airportCode | **PASS** | http=200 n=20 missingCodes=0 vsAk=true |
| 97 | PICKER | positive | type=dutyfree every row has airportCode | **PASS** | http=200 n=20 missingCodes=0 vsAk=true |
| 98 | PICKER | positive | type=lounge BOM terminals match ak | **PASS** | canary terminals=["Terminal 2","Terminal 1"] ak=["Terminal 2","Terminal 1"] same=true |
| 99 | PICKER | positive | type=fasttrack BOM terminals match ak | **PASS** | canary terminals=["Terminal 2","Terminal 1"] ak=["Terminal 2","Terminal 1"] same=true |
| 100 | PICKER | negative | picker junk q=!@#$ type=lounge | **PASS** | canary HTTP 200 n=10 total=10 top=BBA:Chile Chico \| BSZ:Bartlett \| ATL:Atlanta \| DFW:Grapevine \| ak HTTP 200 n=10 total=10 top=BBA:Chile Chico \| BSZ:Bartlett \| ATL:Atlanta \| |
| 101 | PICKER | negative | picker junk q=<script> type=lounge | **PASS** | canary HTTP 200 n=0 total=0 top=(none) \| ak HTTP 200 n=0 total=0 top=(none) \| codes_match |
| 102 | PICKER | negative | picker junk q=zzzzxxx type=fasttrack | **PASS** | canary HTTP 200 n=0 total=0 top=(none) \| ak HTTP 200 n=0 total=0 top=(none) \| codes_match |
| 103 | PICKER | boundary | type=lounge total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 104 | PICKER | boundary | type=fasttrack total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 105 | PICKER | boundary | type=dutyfree total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 106 | PICKER | boundary | type=meetngreet total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 107 | PICKER | boundary | type=porter total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 108 | PICKER | boundary | type=airportcompanion total vs ak (q=a) | **PASS** | canary total=50 ak=50 delta=0 |
| 109 | DETAILS | positive | DEL code-city / address / preOrder(expected yes) / tag | **BUG** | fields={"code":"DEL","city":"New Delhi","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 110 | DETAILS | positive | BOM code-city / address / preOrder(expected yes) / tag | **BUG** | fields={"code":"BOM","city":"Mumbai","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 111 | DETAILS | positive | BLR code-city / address / preOrder(expected yes) / tag | **BUG** | fields={"code":"BLR","city":"Bengaluru","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 112 | DETAILS | positive | CCU code-city / address / preOrder(expected no) / tag | **BUG** | fields={"code":"CCU","city":"Kolkata","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 113 | DETAILS | positive | MAA code-city / address / preOrder(expected no) / tag | **BUG** | fields={"code":"MAA","city":"Chennai","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 114 | DETAILS | positive | PNQ code-city / address / preOrder(expected no) / tag | **BUG** | fields={"code":"PNQ","city":"Pune","label":null,"address":null,"preOrderEnabled":null,"tag":null,"country":"India"} akPre=null labelOk=true |
| 115 | DETAILS | edge | COK city vs ak (Kochi (known city-name catalog diff)) | **PASS** | canary city=Kochi addr=null \| ak city=Kochi |
| 116 | DETAILS | edge | GOI city vs ak (Dabolim (known)) | **PASS** | canary city=Dabolim addr=null \| ak city=Dabolim |
| 117 | DETAILS | edge | CCJ city vs ak (Kozhikode (known)) | **PASS** | canary city=Kozhikode addr=null \| ak city=Kozhikode |
| 118 | DETAILS | edge | DED city vs ak (Dehradun (known)) | **PASS** | canary city=Dehradun addr=null \| ak city=Dehradun |
| 119 | KNOWN | edge | "frankfrt" ranking (known FFT-above-FRA OK) | **PASS** | top=FRA FRA@1 FFT@7 vsAkTop=FRA |
| 120 | KNOWN | edge | "frankfurt" ranking (known FFT-above-FRA OK) | **PASS** | top=FRA FRA@1 FFT@7 vsAkTop=FRA |
| 121 | PARTNER | boundary | pid=smt airport=a order | **PASS** | topCountries=India\|India\|India\|India\|India\|India\|India\|India indiaFirst=true codes=DEL,DXN,HRH,HSS,BOM,BLR |
| 122 | PARTNER | boundary | pid=ent airport=a order | **PASS** | topCountries=India\|India\|India\|India\|India\|India\|India\|India indiaFirst=true codes=DEL,DXN,HRH,HSS,BOM,BLR |
| 123 | PARTNER | boundary | pid=tvs airport=a order | **PASS** | topCountries=India\|India\|India\|India\|India\|India\|India\|India indiaFirst=true codes=DEL,DXN,HRH,HSS,BOM,BLR |
| 124 | PARTNER | boundary | pid=vgm airport=a order | **PASS** | topCountries=India\|India\|India\|India\|India\|India\|India\|India indiaFirst=true codes=DEL,DXN,HRH,HSS,BOM,BLR |
| 125 | PARTNER | boundary | pid=(omit) airport=a order | **PASS** | topCountries=India\|India\|India\|India\|India\|India\|India\|India indiaFirst=true codes=DEL,DXN,HRH,HSS,BOM,BLR |
| 126 | BROWSE | edge | Homepage location blocked/allowed (Seattle/Delhi nearest) | **NOT_TESTED** | API requires airport/q; geo browse not exposed on /v1/flights/airports or /v1/airports/search without q |
| 127 | PARTNER | edge | smt India-first / ent UK lounge-first on blank picker browse | **NOT_TESTED** | needs canary-shop / ak-shop or catalog auth |
| 128 | DETAILS | edge | Local Offers tag smt vs other partners | **NOT_TESTED** | tag always null on sampled /v1/flights/airports hits |
| 129 | E2E | positive | Booking E2E lounge/FT/M&G/porter/DF/companion/flights vs ak-shop | **NOT_TESTED** | book flow not run in this probe |
| 130 | PARITY | boundary | parity q=BOM | **PASS** | canary HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=10 total=10 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \|  |
| 131 | PARITY | boundary | parity q=DEL | **PASS** | canary HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=12 total=65 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \|  |
| 132 | PARITY | boundary | parity q=PNQ | **PASS** | canary HTTP 200 n=4 total=4 top=PNQ:Pune \| SDW:Sindhudurg \| NMI:Navi Mumbai \| BOM:Mumbai \| ak HTTP 200 n=4 total=4 top=PNQ:Pune \| SDW:Sindhudurg \| NMI:Navi Mumbai \| BOM:Mumb |
| 133 | PARITY | boundary | parity q=BLR | **PASS** | canary HTTP 200 n=4 total=4 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| ak HTTP 200 n=4 total=4 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| code |
| 134 | PARITY | boundary | parity q=HYD | **PASS** | canary HTTP 200 n=7 total=7 top=HYD:Hyderabad \| BPM:Hyderabad \| IXX:Bidar \| GBI:Kalaburagi \| ak HTTP 200 n=7 total=7 top=HYD:Hyderabad \| BPM:Hyderabad \| IXX:Bidar \| GBI:Kala |
| 135 | PARITY | boundary | parity q=MAA | **PASS** | canary HTTP 200 n=11 total=11 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP:kadapa \| ak HTTP 200 n=11 total=11 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP: |
| 136 | PARITY | boundary | parity q=CCU | **PASS** | canary HTTP 200 n=4 total=4 top=CCU:Kolkata \| RDP:Durgapur \| IXW:Jamshedpur \| DGH:Deogarh \| ak HTTP 200 n=4 total=4 top=CCU:Kolkata \| RDP:Durgapur \| IXW:Jamshedpur \| DGH:Deo |
| 137 | PARITY | boundary | parity q=GOI | **PASS** | canary HTTP 200 n=8 total=8 top=GOI:Dabolim \| GOX:Mopa \| IXG:Belagavi \| HBX:Hubli \| ak HTTP 200 n=8 total=8 top=GOI:Dabolim \| GOX:Mopa \| IXG:Belagavi \| HBX:Hubli \| codes_ma |
| 138 | PARITY | boundary | parity q=AMD | **PASS** | canary HTTP 200 n=5 total=5 top=AMD:Ahmedabad \| BDQ:Vadodara \| BHU:Bhavnagar \| HSR:Rajkot \| ak HTTP 200 n=5 total=5 top=AMD:Ahmedabad \| BDQ:Vadodara \| BHU:Bhavnagar \| HSR:Ra |
| 139 | PARITY | boundary | parity q=COK | **PASS** | canary HTTP 200 n=4 total=4 top=COK:Kochi \| CCJ:Kozhikode \| CJB:Coimbatore \| IXM:Madurai \| ak HTTP 200 n=4 total=4 top=COK:Kochi \| CCJ:Kozhikode \| CJB:Coimbatore \| IXM:Madur |
| 140 | PARITY | boundary | parity q=LHR | **PASS** | canary HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| ak HTTP 200 n=4 total=4 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \ |
| 141 | PARITY | boundary | parity q=DXB | **PASS** | canary HTTP 200 n=4 total=4 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| ak HTTP 200 n=4 total=4 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| codes_match |
| 142 | PARITY | boundary | parity q=SIN | **PASS** | canary HTTP 200 n=13 total=31 top=LKO:Lucknow \| KNU:Kanpur \| AYJ:Ayodhya \| VSV:Shravasti \| ak HTTP 200 n=13 total=31 top=LKO:Lucknow \| KNU:Kanpur \| AYJ:Ayodhya \| VSV:Shravas |
| 143 | PARITY | boundary | parity q=BKK | **PASS** | canary HTTP 200 n=4 total=4 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| PYX:Pattaya \| ak HTTP 200 n=4 total=4 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| |
| 144 | PARITY | boundary | parity q=CDG | **PASS** | canary HTTP 200 n=4 total=4 top=CDG:Paris \| XS6:Paris \| LBG:Paris \| XPG:Paris \| ak HTTP 200 n=4 total=4 top=CDG:Paris \| XS6:Paris \| LBG:Paris \| XPG:Paris \| codes_match |
| 145 | PARITY | boundary | parity q=JFK | **PASS** | canary HTTP 200 n=4 total=4 top=JFK:Springfield Gardens \| LGA:New York Mills \| FRG:Farmingdale \| TEB:Azle \| ak HTTP 200 n=4 total=4 top=JFK:Springfield Gardens \| LGA:New York  |
| 146 | PARITY | boundary | parity q=SEA | **PASS** | canary HTTP 200 n=13 total=139 top=SEA:Seattle \| RNT:Renton \| TIW:Tacoma \| KEH:Kenmore \| ak HTTP 200 n=13 total=139 top=SEA:Seattle \| RNT:Renton \| TIW:Tacoma \| KEH:Kenmore \ |
| 147 | PARITY | boundary | parity q=mumbai | **PASS** | canary HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| ak HTTP 200 n=7 total=7 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman \| code |
| 148 | PARITY | boundary | parity q=delhi | **PASS** | canary HTTP 200 n=6 total=6 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| ak HTTP 200 n=6 total=6 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| code |
| 149 | PARITY | boundary | parity q=chennai | **PASS** | canary HTTP 200 n=4 total=4 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP:kadapa \| ak HTTP 200 n=4 total=4 top=MAA:Chennai \| TIR:Tirupati \| PNY:Puducherry \| CDP:kada |
| 150 | PARITY | boundary | parity q=bangalore | **PASS** | canary HTTP 200 n=5 total=5 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| ak HTTP 200 n=5 total=5 top=BLR:Bengaluru \| MYQ:Mysuru \| SXV:Salem \| CDP:kadapa \| code |
| 151 | PARITY | boundary | parity q=hyderabad | **PASS** | canary HTTP 200 n=6 total=6 top=HDD:Hyderabad \| BDN:Badin \| MPD:Mirpur Khas \| WNS:Nawabshah \| ak HTTP 200 n=6 total=6 top=HDD:Hyderabad \| BDN:Badin \| MPD:Mirpur Khas \| WNS:N |
| 152 | PARITY | boundary | parity q=paris | **PASS** | canary HTTP 200 n=12 total=24 top=ORY:Paris \| XJY:Palaiseau \| JEV:Courcouronnes \| JDP:Issy-les-Moulineaux \| ak HTTP 200 n=12 total=24 top=ORY:Paris \| XJY:Palaiseau \| JEV:Cour |
| 153 | PARITY | boundary | parity q=dubai | **PASS** | canary HTTP 200 n=9 total=9 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| ak HTTP 200 n=9 total=9 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| codes_match |
| 154 | PARITY | boundary | parity q=singapore | **PASS** | canary HTTP 200 n=4 total=4 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| TGA:Singapore \| ak HTTP 200 n=4 total=4 top=SIN:Singapore \| QPG:Singapore \| XSP:Singapore \| T |
| 155 | PARITY | boundary | parity q=bangkok | **PASS** | canary HTTP 200 n=8 total=8 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| PYX:Pattaya \| ak HTTP 200 n=8 total=8 top=BKK:Bangkok \| DMK:Bangkok \| PMM:Phanom Sarakham \| |
| 156 | PARITY | boundary | parity q=seattle | **PASS** | canary HTTP 200 n=13 total=13 top=SEA:Seattle \| RNT:Renton \| TIW:Tacoma \| KEH:Kenmore \| ak HTTP 200 n=13 total=13 top=SEA:Seattle \| RNT:Renton \| TIW:Tacoma \| KEH:Kenmore \|  |

## Notes

- Known don't-report (changelog): frankfrt/FFT, total drop-by-3 after page 1, nearby missing detail fields, COK/GOI/CCJ/DED city names, M&G/Porter/Companion ≤3 fewer.
- Catalog `34.100.165.39:8181|:8686` returns 401 with partner staging token — not in this run.
- Homepage geo browse / Local Offers / E2E book → NOT_TESTED (shop or catalog auth).

JSON: `travel-apis\flight\reports\eng943-airport-search-canary-vs-ak-2026-11-27.json`