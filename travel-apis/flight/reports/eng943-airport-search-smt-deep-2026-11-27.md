# ENG-943 DEEP — Airport search SMT · canary vs ak

**Ran:** 2026-11-27T10:53:51.213Z
**Partner:** `smt` · tier `10997401` · Web Dev SMT guest
**Canary:** `https://canary-api.travelvip.ai`
**AK:** `https://ak-api.travelvip.ai`
**Cases:** 297

## Score

| PASS | BUG | DIFF | NOT_TESTED |
|-----:|----:|-----:|-----------:|
| 173 | 35 | 87 | 2 |

### By kind

| Kind | PASS | BUG | DIFF | NT |
|------|-----:|----:|-----:|---:|
| positive | 102 | 28 | 33 | 2 |
| boundary | 32 | 0 | 43 | 0 |
| negative | 24 | 6 | 1 | 0 |
| edge | 15 | 1 | 10 | 0 |

### By section

| Section | PASS | BUG | DIFF | NT |
|---------|-----:|----:|-----:|---:|
| FLIGHT_CODE | 11 | 0 | 9 | 0 |
| FLIGHT_NAME | 4 | 1 | 1 | 0 |
| FLIGHT_CITY | 1 | 0 | 14 | 0 |
| FLIGHT_NORMALIZE | 3 | 0 | 6 | 0 |
| FLIGHT_TYPO | 8 | 1 | 6 | 0 |
| FLIGHT_NEARBY | 4 | 0 | 4 | 0 |
| FLIGHT_PAGE | 1 | 0 | 7 | 0 |
| TRIPTYPE | 7 | 9 | 8 | 0 |
| FLIGHT_JUNK | 16 | 0 | 4 | 0 |
| BROWSE | 1 | 0 | 8 | 1 |
| PICKER | 74 | 18 | 0 | 0 |
| PICKER_PARTNER | 1 | 5 | 0 | 0 |
| DETAILS | 13 | 1 | 0 | 0 |
| KNOWN | 5 | 0 | 0 | 0 |
| PARITY | 24 | 0 | 20 | 0 |
| E2E | 0 | 0 | 0 | 1 |

## BUGs (canary fails contract)

- **#25** [FLIGHT_NAME/positive] name "Chhatrapati" — C HTTP 200 n=5 total=5 top=IXU:Aurangabad | SAG:Shirdi | JLG:Jalgaon | ISK:Nashik | BOM:Mumbai | A HTTP 200 n=5 total=5 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | IXU:Aurangabad | DIFF(top1) | BOM@5
- **#62** [FLIGHT_TYPO/positive] typo "bangalor" — C HTTP 200 n=6 total=6 top=BGR:Bangor | OLD:Old Town | BHB:Bar Harbor | WVL:Waterville | BLR:Bengaluru | A HTTP 200 n=6 total=6 top=BLR:Bengaluru | MYQ:Mysuru | SXV:Salem | CDP:kadapa | BGR:Bangor | DIFF(top1) | @5
- **#82** [TRIPTYPE/positive] {"airport":"BOM","tripType":"domestic"} — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | DIFF(tail/total)
- **#83** [TRIPTYPE/positive] {"airport":"DEL","tripType":"domestic"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=4 total=4 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DIFF(tail/total)
- **#86** [TRIPTYPE/negative] {"airport":"LHR","tripType":"domestic"} — C HTTP 200 n=4 total=4 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#87** [TRIPTYPE/negative] {"airport":"DXB","tripType":"domestic"} — C HTTP 200 n=4 total=4 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#88** [TRIPTYPE/negative] {"airport":"SIN","tripType":"domestic"} — C HTTP 200 n=18 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | LKO:Lucknow | A HTTP 200 n=7 total=7 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | SDW:Sindhudurg | DIFF(top1)
- **#89** [TRIPTYPE/negative] {"airport":"CDG","tripType":"domestic"} — C HTTP 200 n=4 total=4 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#90** [TRIPTYPE/negative] {"airport":"JFK","tripType":"domestic"} — C HTTP 200 n=4 total=4 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#95** [TRIPTYPE/edge] {"airport":"del","tripType":"DOMESTIC"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=4 total=4 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DIFF(tail/total)
- **#105** [TRIPTYPE/negative] {"q":"LHR","type":"lounge","tripType":"domestic"} — C HTTP 200 n=4 total=4 top=LHR:London | LTN:London | LCY:London | LGW:London | A HTTP 200 n=4 total=4 top=LHR:London | LTN:London | LCY:London | LGW:London | parity
- **#148** [PICKER/positive] type=lounge code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#151** [PICKER/positive] type=lounge city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#154** [PICKER/positive] type=lounge city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#160** [PICKER/positive] type=fasttrack code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#163** [PICKER/positive] type=fasttrack city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#166** [PICKER/positive] type=fasttrack city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#172** [PICKER/positive] type=dutyfree code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#175** [PICKER/positive] type=dutyfree city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#178** [PICKER/positive] type=dutyfree city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#184** [PICKER/positive] type=meetngreet code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#187** [PICKER/positive] type=meetngreet city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#190** [PICKER/positive] type=meetngreet city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#196** [PICKER/positive] type=porter code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#199** [PICKER/positive] type=porter city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#202** [PICKER/positive] type=porter city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#208** [PICKER/positive] type=airportcompanion code DEL first — rank=14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú
- **#211** [PICKER/positive] type=airportcompanion city/typo "mumbay" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=13 pickerExtra=0 flightExtra=12 top=(none)
- **#214** [PICKER/positive] type=airportcompanion city/typo "chenai" (no flight-nearby inject) — rank=MISS pickerN=0 flightN=10 pickerExtra=0 flightExtra=9 top=(none)
- **#228** [PICKER_PARTNER/positive] SMT order type=lounge — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#230** [PICKER_PARTNER/positive] SMT order type=dutyfree — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#231** [PICKER_PARTNER/positive] SMT order type=meetngreet — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#232** [PICKER_PARTNER/positive] SMT order type=porter — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#233** [PICKER_PARTNER/positive] SMT order type=airportcompanion — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#247** [DETAILS/positive] Local Offers tag present for SMT (BOM) — canary.tag=null ak.tag=null

## Top-1 DIFFs (canary ranking ≠ ak)

- **#14** [FLIGHT_CODE] code "SIN" — C HTTP 200 n=18 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | LKO:Lucknow | A HTTP 200 n=18 total=31 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | SIN:Singapore | DIFF(top1) | SIN@1
- **#32** [FLIGHT_CITY] city/country "london" — C HTTP 200 n=14 total=14 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=17 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | LGW:London | DIFF(top1)
- **#33** [FLIGHT_CITY] city/country "paris" — C HTTP 200 n=10 total=10 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | ORY:Paris | A HTTP 200 n=17 total=24 top=ORY:Paris | XJY:Palaiseau | JEV:Courcouronnes | JDP:Issy-les-Moulineaux | DLP:Magny-le-Hongre | DIFF(top1)
- **#34** [FLIGHT_CITY] city/country "new york" — C HTTP 200 n=18 total=68 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | BUF:Buffalo | A HTTP 200 n=18 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | FDK:Frederick | ZAC:York | DIFF(top1)
- **#39** [FLIGHT_CITY] city/country "maharashtra" — C HTTP 200 n=18 total=19 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | NAG:Nagpur | A HTTP 200 n=5 total=5 top=RTC:Ratnagiri | KLH:Kolhapur | GOX:Mopa | SDW:Sindhudurg | SSE:Solapur | DIFF(top1)
- **#40** [FLIGHT_CITY] city/country "karnataka" — C HTTP 200 n=11 total=11 top=BLR:Bengaluru | MYQ:Mysuru | SXV:Salem | CDP:kadapa | IXE:Mangaluru | A HTTP 200 n=5 total=5 top=RQY:Shivamogga | IXE:Mangaluru | HBX:Hubli | VDY:Ballari | IXX:Bidar | DIFF(top1)
- **#41** [FLIGHT_CITY] city/country "united kingdom" — C HTTP 200 n=18 total=227 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=18 total=2521 top=EFK:Newport | MVL:Morrisville | HIE:Whitefield | MPV:Barre | NDV:Glassmanor | DIFF(top1)
- **#57** [FLIGHT_TYPO] typo "londn" — C HTTP 200 n=18 total=20 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=16 total=20 top=LGW:London | BQH:London | LHR:London | FAB:Farnborough | STN:London | DIFF(top1) | @1
- **#58** [FLIGHT_TYPO] typo "dubaii" — C HTTP 200 n=11 total=11 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | A HTTP 200 n=13 total=13 top=DUB:Dublin | KKY:Kilkenny | WEX:Castlebridge | WAT:Waterford | DXB:Dubai | DIFF(top1) | @1
- **#97** [TRIPTYPE] {"airport":"del","tripType":"<script>"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#98** [TRIPTYPE] {"airport":"del","tripType":"!@#$"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#100** [TRIPTYPE] {"airport":"del","tripType":"GARBAGE"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#101** [TRIPTYPE] {"airport":"del","tripType":"true"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#102** [TRIPTYPE] {"airport":"del","tripType":"domestic,"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#103** [TRIPTYPE] {"airport":"<script>","tripType":"domestic"} — C HTTP 200 n=8 total=8 top=EVA:Evadale | BPT:Beaumont | LCH:Lake Charles | CWF:Lake Charles | SMP:Arawa | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#121** [FLIGHT_JUNK] junk "null" — C HTTP 200 n=18 total=28 top=LIT:Little Rock | LRF:Jacksonville | SGT:Stuttgart | HOT:Hot Springs | MGW:Morgantown | A HTTP 200 n=16 total=26 top=NLL:Nullagine | CKW:Nullagine | GBW:Nullagine | HLL:Hillside | NUR:Aberfoyle Park | DIFF(top1)
- **#268** [PARITY] parity "SIN" — C HTTP 200 n=15 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | LKO:Lucknow | A HTTP 200 n=15 total=31 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | SIN:Singapore | DIFF(top1)
- **#283** [PARITY] parity "hyderabad" — C HTTP 200 n=5 total=5 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HDD:Hyderabad | A HTTP 200 n=6 total=6 top=HDD:Hyderabad | BDN:Badin | MPD:Mirpur Khas | WNS:Nawabshah | HYD:Hyderabad | DIFF(top1)
- **#286** [PARITY] parity "london" — C HTTP 200 n=14 total=14 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=14 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | LGW:London | DIFF(top1)
- **#287** [PARITY] parity "paris" — C HTTP 200 n=10 total=10 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | ORY:Paris | A HTTP 200 n=14 total=24 top=ORY:Paris | XJY:Palaiseau | JEV:Courcouronnes | JDP:Issy-les-Moulineaux | DLP:Magny-le-Hongre | DIFF(top1)
- **#292** [PARITY] parity "new york" — C HTTP 200 n=15 total=69 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | BUF:Buffalo | A HTTP 200 n=15 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | FDK:Frederick | ZAC:York | DIFF(top1)
- **#293** [PARITY] parity "frankfurt" — C HTTP 200 n=9 total=9 top=FFT:Frankfort | LEX:Lexington | LOU:Louisville | SDF:Louisville | FRA:Frankfurt am Main | A HTTP 200 n=7 total=7 top=FRA:Frankfurt am Main | XS7:Frankfurt am Main | QGV:Neu Isenburg | ZRB:Frankfurt am Main | HHN:Frankfurt am Main | DIFF(top1)

## All DIFFs (87)

- **#1** [FLIGHT_CODE] code "DEL" — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=17 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#2** [FLIGHT_CODE] code "BOM" — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | LVR:Lucas do Rio
- **#5** [FLIGHT_CODE] code "del" — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=17 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#6** [FLIGHT_CODE] code "bom" — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | LVR:Lucas do Rio
- **#7** [FLIGHT_CODE] code "Del" — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=17 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#8** [FLIGHT_CODE] code " BOM " — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | LVR:Lucas do Rio
- **#10** [FLIGHT_CODE] code "HYD" — C HTTP 200 n=7 total=7 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HYG:Azle | A HTTP 200 n=7 total=7 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HDD:Hyderabad
- **#14** [FLIGHT_CODE] code "SIN" — C HTTP 200 n=18 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | LKO:Lucknow | A HTTP 200 n=18 total=31 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | SIN:Sin
- **#17** [FLIGHT_CODE] code "SEA" — C HTTP 200 n=18 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | MSE:Westgate on Sea | A HTTP 200 n=18 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | SAS:Salton
- **#26** [FLIGHT_NAME] name "indira gandhi" — C HTTP 200 n=18 total=180 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | HYD:Hyderabad | A HTTP 200 n=18 total=181 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | HYD:Hyderabad | 
- **#27** [FLIGHT_CITY] city/country "mumbai" — C HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | A HTTP 200 n=7 total=7 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SIM:Arawa | DIFF(tail/total)
- **#28** [FLIGHT_CITY] city/country "new delhi" — C HTTP 200 n=4 total=4 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | A HTTP 200 n=17 total=549 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DQO:Delhi | DIFF(tail/total)
- **#29** [FLIGHT_CITY] city/country "delhi" — C HTTP 200 n=5 total=5 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DQO:Delhi | A HTTP 200 n=6 total=6 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DQO:Delhi | DIFF(tail/tota
- **#30** [FLIGHT_CITY] city/country "goa" — C HTTP 200 n=4 total=4 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | A HTTP 200 n=5 total=5 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | GOA:Mele | DIFF(tail/total)
- **#31** [FLIGHT_CITY] city/country "india" — C HTTP 200 n=18 total=172 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=183 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF(t
- **#32** [FLIGHT_CITY] city/country "london" — C HTTP 200 n=14 total=14 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=17 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | LGW:London | 
- **#33** [FLIGHT_CITY] city/country "paris" — C HTTP 200 n=10 total=10 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | ORY:Paris | A HTTP 200 n=17 total=24 top=ORY:Paris | XJY:Palaiseau | JEV:Courcouronnes | JDP:Issy-les-Moulineaux | DLP:Magn
- **#34** [FLIGHT_CITY] city/country "new york" — C HTTP 200 n=18 total=68 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | BUF:Buffalo | A HTTP 200 n=18 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | 
- **#35** [FLIGHT_CITY] city/country "dubai" — C HTTP 200 n=5 total=5 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | A HTTP 200 n=9 total=9 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | DIFF(tail/total)
- **#37** [FLIGHT_CITY] city/country "bangkok" — C HTTP 200 n=4 total=4 top=BKK:Bangkok | DMK:Bangkok | PMM:Phanom Sarakham | PYX:Pattaya | A HTTP 200 n=8 total=8 top=BKK:Bangkok | DMK:Bangkok | PMM:Phanom Sarakham | PYX:Pattaya | DVO:Davao | DIFF(t
- **#38** [FLIGHT_CITY] city/country "seattle" — C HTTP 200 n=6 total=6 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | A HTTP 200 n=13 total=13 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | DIFF(tai
- **#39** [FLIGHT_CITY] city/country "maharashtra" — C HTTP 200 n=18 total=19 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | NAG:Nagpur | A HTTP 200 n=5 total=5 top=RTC:Ratnagiri | KLH:Kolhapur | GOX:Mopa | SDW:Sindhudurg | SSE:Solapur | DIFF
- **#40** [FLIGHT_CITY] city/country "karnataka" — C HTTP 200 n=11 total=11 top=BLR:Bengaluru | MYQ:Mysuru | SXV:Salem | CDP:kadapa | IXE:Mangaluru | A HTTP 200 n=5 total=5 top=RQY:Shivamogga | IXE:Mangaluru | HBX:Hubli | VDY:Ballari | IXX:Bidar | DIF
- **#41** [FLIGHT_CITY] city/country "united kingdom" — C HTTP 200 n=18 total=227 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=18 total=2521 top=EFK:Newport | MVL:Morrisville | HIE:Whitefield | MPV:Barre | NDV:Glas
- **#42** [FLIGHT_NORMALIZE] "mumbai" vs "mumbai airport" — canarySame=true akSame=false C[mumbai]=BOM,NMI,PNQ,NMB C[mumbai airport]=BOM,NMI,PNQ,NMB
- **#43** [FLIGHT_NORMALIZE] "mumbai" vs "MUMBAI," — canarySame=true akSame=true C[mumbai]=BOM,NMI,PNQ,NMB C[MUMBAI,]=BOM,NMI,PNQ,NMB
- **#44** [FLIGHT_NORMALIZE] "mumbai" vs "Mumbai" — canarySame=true akSame=true C[mumbai]=BOM,NMI,PNQ,NMB C[Mumbai]=BOM,NMI,PNQ,NMB
- **#45** [FLIGHT_NORMALIZE] "mumbai" vs "MUMBAI" — canarySame=true akSame=true C[mumbai]=BOM,NMI,PNQ,NMB C[MUMBAI]=BOM,NMI,PNQ,NMB
- **#46** [FLIGHT_NORMALIZE] "delhi" vs "new delhi" — canarySame=false akSame=false C[delhi]=DEL,DXN,HRH,HSS,DQO C[new delhi]=DEL,DXN,HRH,HSS
- **#49** [FLIGHT_NORMALIZE] "madras" vs "chennai" — canarySame=false akSame=false C[madras]=MDJ,RDM,TTD,SLE C[chennai]=MAA,TIR,PNY,CDP
- **#51** [FLIGHT_TYPO] typo "mumbay" — C HTTP 200 n=13 total=13 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | YMM:Fort McMurray | A HTTP 200 n=13 total=13 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | BMB:Bumba | DI
- **#52** [FLIGHT_TYPO] typo "chenai" — C HTTP 200 n=10 total=10 top=MAA:Chennai | TIR:Tirupati | PNY:Puducherry | CDP:kadapa | SIN:Singapore | A HTTP 200 n=10 total=10 top=MAA:Chennai | TIR:Tirupati | PNY:Puducherry | CDP:kadapa | SIN:Sing
- **#57** [FLIGHT_TYPO] typo "londn" — C HTTP 200 n=18 total=20 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=16 total=20 top=LGW:London | BQH:London | LHR:London | FAB:Farnborough | STN:London | DI
- **#58** [FLIGHT_TYPO] typo "dubaii" — C HTTP 200 n=11 total=11 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | A HTTP 200 n=13 total=13 top=DUB:Dublin | KKY:Kilkenny | WEX:Castlebridge | WAT:Waterford | DXB:Dubai | DIFF(
- **#64** [FLIGHT_TYPO] typo "punee" — C HTTP 200 n=8 total=8 top=PNQ:Pune | SDW:Sindhudurg | NMI:Navi Mumbai | BOM:Mumbai | CUF:Cuneo | A HTTP 200 n=8 total=8 top=PNQ:Pune | SDW:Sindhudurg | NMI:Navi Mumbai | BOM:Mumbai | DND:Dundee | DIF
- **#65** [FLIGHT_TYPO] typo "goaa" — C HTTP 200 n=16 total=16 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | GOA:Mele | A HTTP 200 n=16 total=16 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | OYA:Goya | DIFF(tail/total)
- **#66** [FLIGHT_NEARBY] nearby after "BOM" — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | LVR:Lucas do Rio
- **#67** [FLIGHT_NEARBY] nearby after "DEL" — C HTTP 200 n=15 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=14 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#71** [FLIGHT_NEARBY] nearby after "mumbai" — C HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | A HTTP 200 n=7 total=7 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SIM:Arawa | DIFF(tail/total) | afterTo
- **#73** [FLIGHT_NEARBY] nearby after "seattle" — C HTTP 200 n=6 total=6 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | A HTTP 200 n=13 total=13 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | DIFF(tai
- **#74** [FLIGHT_PAGE] pages 0-4 airport=del perpage=5 — overlap=[] uniq=28/28 totals=65→62→62→62→62 drop3known=true p0=DEL,DXN,HRH,HSS,AGP,LIS,FUE,BJX akP0=DEL,DXN,HRH,HSS,BJX,AGP,FUE,AGT
- **#75** [FLIGHT_PAGE] pages 0-4 airport=mumb perpage=5 — overlap=[] uniq=23/23 totals=23→20→20→20→ drop3known=true p0=BOM,NMI,PNQ,NMB,MCB,FUM,AUV,MOA akP0=BOM,NMI,PNQ,NMB,FUM,AUV,MCB
- **#76** [FLIGHT_PAGE] pages 0-4 airport=lon perpage=5 — overlap=[] uniq=28/28 totals=61→58→58→58→58 drop3known=true p0=LHR,NHT,FAB,LCY,LGW,STN,KWE,LTN akP0=LON,LCY,NHT,BQH,LGW,LHR,STN,LTN
- **#78** [FLIGHT_PAGE] pages 0-4 airport=par perpage=5 — overlap=[] uniq=4/4 totals=4→→→→ drop3known=false p0=PCW,NQY,PLH,LEQ akP0=PAR,JPU,XPG,XGB,PCW,ORY,ASU,PJC
- **#79** [FLIGHT_PAGE] pages 0-4 airport=new perpage=5 — overlap=[] uniq=28/28 totals=547→544→544→544→544 drop3known=true p0=DEL,DXN,HRH,HSS,NMI,CTS,LGA,EWR akP0=DEL,DXN,HRH,HSS,NYC,CTS,MSY,AKL
- **#80** [FLIGHT_PAGE] pages 0-4 airport=bom perpage=5 — overlap=[] uniq=10/10 totals=10→7→→→ drop3known=true p0=BOM,NMI,PNQ,NMB,SYI,LVR,LAZ,BOA akP0=BOM,NMI,PNQ,NMB,LVR,LAZ,BOA,BMH
- **#81** [FLIGHT_PAGE] pages 0-4 airport=sin perpage=5 — overlap=[] uniq=28/28 totals=31→25→25→25→25 drop3known=false p0=SIN,QPG,XSP,TGA,LKO,IXC,NDC,SDW akP0=LKO,KNU,AYJ,VSV,SIN,SXM,BON,TNF
- **#93** [TRIPTYPE] {"airport":"del","tripType":"international","perpage":20} — C HTTP 200 n=23 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=22 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#97** [TRIPTYPE] {"airport":"del","tripType":"<script>"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#98** [TRIPTYPE] {"airport":"del","tripType":"!@#$"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#99** [TRIPTYPE] {"airport":"del","tripType":""} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=17 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#100** [TRIPTYPE] {"airport":"del","tripType":"GARBAGE"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#101** [TRIPTYPE] {"airport":"del","tripType":"true"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#102** [TRIPTYPE] {"airport":"del","tripType":"domestic,"} — C HTTP 200 n=18 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 400 n=0 total=- top=(none) | DIFF(top1)
- **#103** [TRIPTYPE] {"airport":"<script>","tripType":"domestic"} — C HTTP 200 n=8 total=8 top=EVA:Evadale | BPT:Beaumont | LCH:Lake Charles | CWF:Lake Charles | SMP:Arawa | A HTTP 200 n=0 total=- top=(none) | DIFF(top1)
- **#106** [FLIGHT_JUNK] junk "!@#$" — C HTTP 200 n=18 total=10514 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=10515 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DI
- **#121** [FLIGHT_JUNK] junk "null" — C HTTP 200 n=18 total=28 top=LIT:Little Rock | LRF:Jacksonville | SGT:Stuttgart | HOT:Hot Springs | MGW:Morgantown | A HTTP 200 n=16 total=26 top=NLL:Nullagine | CKW:Nullagine | GBW:Nullagine | HLL:Hi
- **#123** [FLIGHT_JUNK] junk "BOM\u0000DEL" — C HTTP 200 n=18 total=75 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | AGP:Málaga | A HTTP 200 n=18 total=75 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | DEL:New Delhi | DIFF(
- **#124** [FLIGHT_JUNK] junk "mumbai\nairport" — C HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | A HTTP 200 n=16 total=8761 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | DEL:New Delhi | DIFF(tail/total)
- **#126** [BROWSE] browse {"airport":"a","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#128** [BROWSE] browse {"airport":"a","lat":"47.6062","lng":"-122.3321","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#129** [BROWSE] browse {"airport":"a","latitude":"47.6062","longitude":"-122.3321","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#130** [BROWSE] browse {"airport":"a","lat":"28.6139","lng":"77.2090","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#131** [BROWSE] browse {"airport":"a","location":"seattle","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#132** [BROWSE] browse {"airport":"a","location":"delhi","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#133** [BROWSE] browse {"airport":"a","location":"invalid-xyz","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#134** [BROWSE] browse {"airport":"a","location":"","perpage":15} — C HTTP 200 n=18 total=9393 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=18 total=9394 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF
- **#253** [PARITY] parity "BOM" — C HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SYI:Shelbyville | A HTTP 200 n=10 total=10 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | LVR:Lucas do Rio
- **#254** [PARITY] parity "DEL" — C HTTP 200 n=15 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | AGP:Málaga | A HTTP 200 n=14 total=65 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BJX:Colonia Nuevo Méx
- **#257** [PARITY] parity "HYD" — C HTTP 200 n=7 total=7 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HYG:Azle | A HTTP 200 n=7 total=7 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HDD:Hyderabad
- **#268** [PARITY] parity "SIN" — C HTTP 200 n=15 total=28 top=SIN:Singapore | QPG:Singapore | XSP:Singapore | TGA:Singapore | LKO:Lucknow | A HTTP 200 n=15 total=31 top=LKO:Lucknow | KNU:Kanpur | AYJ:Ayodhya | VSV:Shravasti | SIN:Sin
- **#275** [PARITY] parity "SEA" — C HTTP 200 n=15 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | MSE:Westgate on Sea | A HTTP 200 n=15 total=139 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | SAS:Salton
- **#278** [PARITY] parity "mumbai" — C HTTP 200 n=4 total=4 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | A HTTP 200 n=7 total=7 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | SIM:Arawa | DIFF(tail/total)
- **#279** [PARITY] parity "delhi" — C HTTP 200 n=5 total=5 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DQO:Delhi | A HTTP 200 n=6 total=6 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | DQO:Delhi | DIFF(tail/tota
- **#282** [PARITY] parity "bengaluru" — C HTTP 200 n=4 total=4 top=BLR:Bengaluru | MYQ:Mysuru | SXV:Salem | CDP:kadapa | A HTTP 200 n=6 total=6 top=BLR:Bengaluru | MYQ:Mysuru | SXV:Salem | CDP:kadapa | BEP:Ballari | DIFF(tail/total)
- **#283** [PARITY] parity "hyderabad" — C HTTP 200 n=5 total=5 top=HYD:Hyderabad | BPM:Hyderabad | IXX:Bidar | GBI:Kalaburagi | HDD:Hyderabad | A HTTP 200 n=6 total=6 top=HDD:Hyderabad | BDN:Badin | MPD:Mirpur Khas | WNS:Nawabshah | HYD:Hyd
- **#284** [PARITY] parity "kolkata" — C HTTP 200 n=4 total=4 top=CCU:Kolkata | RDP:Durgapur | IXW:Jamshedpur | DGH:Deogarh | A HTTP 200 n=5 total=5 top=CCU:Kolkata | RDP:Durgapur | IXW:Jamshedpur | DGH:Deogarh | KXB:Kabupaten Kolaka | DIF
- **#285** [PARITY] parity "pune" — C HTTP 200 n=4 total=4 top=PNQ:Pune | SDW:Sindhudurg | NMI:Navi Mumbai | BOM:Mumbai | A HTTP 200 n=15 total=23 top=PNQ:Pune | SDW:Sindhudurg | NMI:Navi Mumbai | BOM:Mumbai | PIC:Pine Cay | DIFF(tail/t
- **#286** [PARITY] parity "london" — C HTTP 200 n=14 total=14 top=LHR:London | NHT:London | FAB:Farnborough | LCY:London | LGW:London | A HTTP 200 n=14 total=22 top=YXU:London | XDQ:London | XIB:Ingersoll | YQS:St. Thomas | LGW:London | 
- **#287** [PARITY] parity "paris" — C HTTP 200 n=10 total=10 top=CDG:Paris | XS6:Paris | LBG:Paris | XPG:Paris | ORY:Paris | A HTTP 200 n=14 total=24 top=ORY:Paris | XJY:Palaiseau | JEV:Courcouronnes | JDP:Issy-les-Moulineaux | DLP:Magn
- **#288** [PARITY] parity "dubai" — C HTTP 200 n=5 total=5 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | A HTTP 200 n=9 total=9 top=DXB:Dubai | XS4:Dubai | SHJ:Sharjah | NHD:Dubai | DWC:Dubai | DIFF(tail/total)
- **#290** [PARITY] parity "bangkok" — C HTTP 200 n=4 total=4 top=BKK:Bangkok | DMK:Bangkok | PMM:Phanom Sarakham | PYX:Pattaya | A HTTP 200 n=8 total=8 top=BKK:Bangkok | DMK:Bangkok | PMM:Phanom Sarakham | PYX:Pattaya | DVO:Davao | DIFF(t
- **#291** [PARITY] parity "seattle" — C HTTP 200 n=6 total=6 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | A HTTP 200 n=13 total=13 top=SEA:Seattle | RNT:Renton | TIW:Tacoma | KEH:Kenmore | LKE:Seattle | DIFF(tai
- **#292** [PARITY] parity "new york" — C HTTP 200 n=15 total=69 top=JFK:Springfield Gardens | LGA:New York Mills | FRG:Farmingdale | TEB:Azle | BUF:Buffalo | A HTTP 200 n=15 total=572 top=THV:Thomasville | MDT:Harrisburg | LNS:Lancaster | 
- **#293** [PARITY] parity "frankfurt" — C HTTP 200 n=9 total=9 top=FFT:Frankfort | LEX:Lexington | LOU:Louisville | SDF:Louisville | FRA:Frankfurt am Main | A HTTP 200 n=7 total=7 top=FRA:Frankfurt am Main | XS7:Frankfurt am Main | QGV:Neu 
- **#294** [PARITY] parity "india" — C HTTP 200 n=15 total=172 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | A HTTP 200 n=15 total=183 top=DEL:New Delhi | DXN:Noida | HRH:Aligarh | HSS:Hisar | BOM:Mumbai | DIFF(t
- **#295** [PARITY] parity "goa" — C HTTP 200 n=4 total=4 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | A HTTP 200 n=5 total=5 top=GOI:Dabolim | GOX:Mopa | IXG:Belagavi | HBX:Hubli | GOA:Mele | DIFF(tail/total)

JSON: `travel-apis\flight\reports\eng943-airport-search-smt-deep-2026-11-27.json`