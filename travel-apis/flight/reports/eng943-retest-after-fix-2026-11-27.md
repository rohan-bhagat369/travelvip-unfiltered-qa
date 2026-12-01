# ENG-943 retest after fix (SMT · canary)

**Ran:** 2026-11-27T15:16:36.011Z
**Canary:** https://canary-api.travelvip.ai · **AK:** https://ak-api.travelvip.ai · partner SMT

## Score

| PASS | BUG | KNOWN | NOT_TESTED |
|-----:|----:|------:|-----------:|
| 16 | 26 | 13 | 0 |

## By original bug id

| Bug# | PASS | BUG | KNOWN | NT | Verdict |
|------|-----:|----:|------:|---:|---------|
| 1 | 5 | 0 | 0 | 0 | PASS |
| 2 | 2 | 0 | 0 | 0 | PASS |
| 3 | 0 | 0 | 5 | 0 | KNOWN/NT |
| 4 | 0 | 6 | 0 | 0 | **FAIL** |
| 5 | 1 | 6 | 0 | 0 | **FAIL** |
| 6 | 0 | 6 | 0 | 0 | **FAIL** |
| 7 | 0 | 0 | 6 | 0 | KNOWN/NT |
| 8 | 1 | 5 | 1 | 0 | **FAIL** |
| 9 | 0 | 1 | 0 | 0 | **FAIL** |
| 10 | 0 | 1 | 0 | 0 | **FAIL** |
| 11 | 0 | 1 | 0 | 0 | **FAIL** |
| 12 | 4 | 0 | 0 | 0 | PASS |
| 13 | 0 | 0 | 1 | 0 | KNOWN/NT |
| SMOKE | 3 | 0 | 0 | 0 | PASS |

## Failures

- **#4** lounge LHR+domestic hides LHR — HTTP 200 n=4 hasLHR=true top=LHR:London | LTN:London | LCY:London | LGW:London
- **#4** porter LHR+domestic hides LHR — HTTP 200 n=4 hasLHR=true top=LHR:London | LTN:London | LCY:London | LGW:London
- **#4** meetngreet LHR+domestic hides LHR — HTTP 200 n=4 hasLHR=true top=LHR:London | LTN:London | LCY:London | LGW:London
- **#4** dutyfree LHR+domestic hides LHR — HTTP 200 n=4 hasLHR=true top=LHR:London | LTN:London | LCY:London | LGW:London
- **#4** airportcompanion LHR+domestic hides LHR — HTTP 200 n=4 hasLHR=true top=LHR:London | LTN:London | LCY:London | LGW:London
- **#4** fasttrack domestic BOM (dev: no Indian FT → empty OK) — HTTP 200 n=5 top=BOM:Mumbai | BMH:Gumine | UDI:Uberlândia | OPS:Sinop
- **#5** lounge code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#5** fasttrack code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#5** dutyfree code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#5** meetngreet code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#5** porter code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#5** airportcompanion code DEL first — HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México | CCC:Municipio de Morón | AGP:Málaga | IGR:Departamento de Iguazú | LMM:Los Mochis
- **#6** lounge typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#6** porter typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#6** meetngreet typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#6** dutyfree typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#6** airportcompanion typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#6** fasttrack typo mumbay → BOM — HTTP 200 n=0 BOM@MISS top=(none)
- **#8** SMT India-first type=lounge q=a — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#8** SMT India-first type=porter q=a — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#8** SMT India-first type=meetngreet q=a — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#8** SMT India-first type=dutyfree q=a — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#8** SMT India-first type=airportcompanion q=a — indiaFirst=false top=MNI:Montserrat | LCG:Culleredo | PPT:Papeete | MFM:Macau | PAC:Curundú | AMD:Ahmedabad countries=Montserrat|Spain|French Polynesia|Macau S.A.R.|Panama|India
- **#9** name Chhatrapati → BOM — canary BOM@5 top=IXU:Aurangabad | SAG:Shirdi | JLG:Jalgaon | ISK:Nashik | BOM:Mumbai | ak BOM@1 top=BOM:Mumbai | NMI:Navi Mumbai | PNQ:Pune | NMB:Daman | IXU:Aurangabad
- **#10** typo bangalor → BLR (dev: being looked into) — top=BGR BLR@5 | ak top=BLR BLR@1 top=BGR:Bangor | OLD:Old Town | BHB:Bar Harbor | WVL:Waterville | BLR:Bengaluru
- **#11** synonym madras → MAA (dev: alias not picked up yet) — MAA@MISS top=MDJ:Madras | RDM:Redmond | TTD:Portland | SLE:Salem | ak MAA@5 top=MDJ:Madras | RDM:Redmond | TTD:Portland | SLE:Salem | MAA:Chennai

## Full

| # | Bug | Rule | Status | Actual |
|---|-----|------|--------|--------|
| 1 | 1 | domestic hides LHR | **PASS** | HTTP 200 n=0 hasLHR=false allIndia=true top=(none) |
| 2 | 1 | domestic hides DXB | **PASS** | HTTP 200 n=0 hasDXB=false allIndia=true top=(none) |
| 3 | 1 | domestic hides SIN | **PASS** | HTTP 200 n=7 hasSIN=false allIndia=true top=LKO:Lucknow \| KNU:Kanpur \| AYJ:Ayodhya \| VSV:Shravasti |
| 4 | 1 | domestic hides CDG | **PASS** | HTTP 200 n=0 hasCDG=false allIndia=true top=(none) |
| 5 | 1 | domestic hides JFK | **PASS** | HTTP 200 n=0 hasJFK=false allIndia=true top=(none) |
| 6 | 2 | domestic BOM India-only | **PASS** | HTTP 200 n=4 nonIndia=0 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman |
| 7 | 2 | domestic DEL India-only | **PASS** | HTTP 200 n=4 nonIndia=0 top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar |
| 8 | 3 | invalid tripType=<script> (by design → international) | **KNOWN** | canary HTTP 400 n=0 top=(none) \| ak HTTP 400 n=0 |
| 9 | 3 | invalid tripType=!@#$ (by design → international) | **KNOWN** | canary HTTP 400 n=0 top=(none) \| ak HTTP 400 n=0 |
| 10 | 3 | invalid tripType=GARBAGE (by design → international) | **KNOWN** | canary HTTP 400 n=0 top=(none) \| ak HTTP 400 n=0 |
| 11 | 3 | invalid tripType=true (by design → international) | **KNOWN** | canary HTTP 400 n=0 top=(none) \| ak HTTP 400 n=0 |
| 12 | 3 | invalid tripType=domestic, (by design → international) | **KNOWN** | canary HTTP 400 n=0 top=(none) \| ak HTTP 400 n=0 |
| 13 | 4 | lounge LHR+domestic hides LHR | **BUG** | HTTP 200 n=4 hasLHR=true top=LHR:London \| LTN:London \| LCY:London \| LGW:London |
| 14 | 4 | porter LHR+domestic hides LHR | **BUG** | HTTP 200 n=4 hasLHR=true top=LHR:London \| LTN:London \| LCY:London \| LGW:London |
| 15 | 4 | meetngreet LHR+domestic hides LHR | **BUG** | HTTP 200 n=4 hasLHR=true top=LHR:London \| LTN:London \| LCY:London \| LGW:London |
| 16 | 4 | dutyfree LHR+domestic hides LHR | **BUG** | HTTP 200 n=4 hasLHR=true top=LHR:London \| LTN:London \| LCY:London \| LGW:London |
| 17 | 4 | airportcompanion LHR+domestic hides LHR | **BUG** | HTTP 200 n=4 hasLHR=true top=LHR:London \| LTN:London \| LCY:London \| LGW:London |
| 18 | 4 | fasttrack domestic BOM (dev: no Indian FT → empty OK) | **BUG** | HTTP 200 n=5 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 19 | 5 | lounge code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 20 | 5 | fasttrack code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 21 | 5 | dutyfree code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 22 | 5 | meetngreet code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 23 | 5 | porter code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 24 | 5 | airportcompanion code DEL first | **BUG** | HTTP 200 n=20 DEL@14 top=BJX:Colonia Nuevo México \| CCC:Municipio de Morón \| AGP:Málaga \| IGR:Departamento de Iguazú \| LMM:Los Mochis |
| 25 | 5 | lounge code BOM first (control) | **PASS** | BOM@1 top=BOM:Mumbai \| BMH:Gumine \| UDI:Uberlândia \| OPS:Sinop |
| 26 | 6 | lounge typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 27 | 6 | porter typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 28 | 6 | meetngreet typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 29 | 6 | dutyfree typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 30 | 6 | airportcompanion typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 31 | 6 | fasttrack typo mumbay → BOM | **BUG** | HTTP 200 n=0 BOM@MISS top=(none) |
| 32 | 7 | lounge typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 33 | 7 | porter typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 34 | 7 | meetngreet typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 35 | 7 | dutyfree typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 36 | 7 | airportcompanion typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 37 | 7 | fasttrack typo chenai → MAA | **KNOWN** | HTTP 200 n=0 (no inventory for query/type?) |
| 38 | 8 | SMT India-first type=lounge q=a | **BUG** | indiaFirst=false top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú \| AMD:Ahmedabad countries=Montserrat\|Spain\|French Polynesia\| |
| 39 | 8 | SMT India-first type=porter q=a | **BUG** | indiaFirst=false top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú \| AMD:Ahmedabad countries=Montserrat\|Spain\|French Polynesia\| |
| 40 | 8 | SMT India-first type=meetngreet q=a | **BUG** | indiaFirst=false top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú \| AMD:Ahmedabad countries=Montserrat\|Spain\|French Polynesia\| |
| 41 | 8 | SMT India-first type=dutyfree q=a | **BUG** | indiaFirst=false top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú \| AMD:Ahmedabad countries=Montserrat\|Spain\|French Polynesia\| |
| 42 | 8 | SMT India-first type=airportcompanion q=a | **BUG** | indiaFirst=false top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú \| AMD:Ahmedabad countries=Montserrat\|Spain\|French Polynesia\| |
| 43 | 8 | Fast Track q=a global order (no India-first required) | **KNOWN** | n=15 top=MNI:Montserrat \| LCG:Culleredo \| PPT:Papeete \| MFM:Macau \| PAC:Curundú indiaFirst=false |
| 44 | 8 | SMT India-first flight airport=a | **PASS** | indiaFirst=true top=DEL:New Delhi \| DXN:Noida \| HRH:Aligarh \| HSS:Hisar \| BOM:Mumbai \| BLR:Bengaluru |
| 45 | 9 | name Chhatrapati → BOM | **BUG** | canary BOM@5 top=IXU:Aurangabad \| SAG:Shirdi \| JLG:Jalgaon \| ISK:Nashik \| BOM:Mumbai \| ak BOM@1 top=BOM:Mumbai \| NMI:Navi Mumbai \| PNQ:Pune \| NMB:Daman  |
| 46 | 10 | typo bangalor → BLR (dev: being looked into) | **BUG** | top=BGR BLR@5 \| ak top=BLR BLR@1 top=BGR:Bangor \| OLD:Old Town \| BHB:Bar Harbor \| WVL:Waterville \| BLR:Bengaluru |
| 47 | 11 | synonym madras → MAA (dev: alias not picked up yet) | **BUG** | MAA@MISS top=MDJ:Madras \| RDM:Redmond \| TTD:Portland \| SLE:Salem \| ak MAA@5 top=MDJ:Madras \| RDM:Redmond \| TTD:Portland \| SLE:Salem \| MAA:Chennai |
| 48 | 12 | Local Offers tag DXB (data: only DXB/AUH) | **PASS** | tag=Local Offers label=DXB - Dubai pre=0 |
| 49 | 12 | Local Offers tag AUH (data: only DXB/AUH) | **PASS** | tag=Local Offers label=AUH - Khalifah A City pre=0 |
| 50 | 12 | Local Offers tag BOM (data: only DXB/AUH) | **PASS** | tag=null label=BOM - Mumbai pre=1 |
| 51 | 12 | Local Offers tag DEL (data: only DXB/AUH) | **PASS** | tag=null label=DEL - New Delhi pre=1 |
| 52 | 13 | DEL after-top rows (dev: name matches not nearby) | **KNOWN** | top=DEL after=DXN:Noida:Noida International Airport \| HRH:Aligarh:Aligarh Airport \| HSS:Hisar:Hisar Airport \| AGP:Málaga:Málaga-Costa del Sol Airport \| LIS: |
| 53 | SMOKE | smoke "london" | **PASS** | rank=1 top=LHR:London \| NHT:London \| FAB:Farnborough \| LCY:London \| LGW:London |
| 54 | SMOKE | smoke "dubaii" | **PASS** | rank=1 top=DXB:Dubai \| XS4:Dubai \| SHJ:Sharjah \| NHD:Dubai \| DWC:Dubai |
| 55 | SMOKE | smoke "new york" | **PASS** | rank=1 top=JFK:Springfield Gardens \| LGA:New York Mills \| FRG:Farmingdale \| TEB:Azle \| BUF:Buffalo |