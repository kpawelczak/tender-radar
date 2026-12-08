# claude-haiku-5-5, version 1

Measured on 2026-12-08. The [README](README.md) says what these numbers mean, and what they don't.

| Result |  |
| --- | --- |
| Right | 27 of 30 (90%) |
| Good fits scored below 40 | 0 |
| Cost | $0.024 |
| Calls | 30 |
| Input tokens | 105361 |
| Output tokens | 26700 |

| Group | Precision | Recall |
| --- | --- | --- |
| Good, 80 and up | 10 of 10 (100%) | 10 of 10 (100%) |
| Worth reading, 40 and up | 20 of 23 (87%) | 20 of 20 (100%) |

| Label | Scored as good fit | Scored as possible fit | Scored as not a fit | No valid answer |
| --- | --- | --- | --- | --- |
| Good fit | 10 | 0 | 0 | 0 |
| Possible fit | 0 | 10 | 0 | 0 |
| Not a fit | 0 | 3 | 7 | 0 |

## Wrong scores

### [825477-2026](https://ted.europa.eu/pl/notice/-/detail/825477-2026): not a fit, scored 45

Modernizacja Oczyszczalni Ścieków w Bukownie

- **Label:** A sewage treatment plant in małopolskie, but construction only, from a ready design.
- **Claude:** A wastewater treatment plant in małopolskie (PL21A) is close to the office's field, but the main scope is construction based on an existing design. The design share for the contractor is unclear, and the notice names no construction partner.

### [819131-2026](https://ted.europa.eu/pl/notice/-/detail/819131-2026): not a fit, scored 74

OPRACOWANIE DOKUMENTACJI PROJEKTOWEJ DLA ROZBIÓRKI I BUDOWY 5 OBIEKTÓW MOSTOWYCH Z PODZIAŁEM NA 5 ZADAŃ (...)

- **Label:** Design in śląskie, but of road bridges. Most of them cross rivers, and none is river works.
- **Claude:** Design of river bridges in the śląskie province is work the office does, and lot 1 (the bridge over the Mała Panew) fits best. Against it: these are road bridges on regional roads, ordered by a road authority, so the work sits close to road design, which the office does not do.

### [834737-2026](https://ted.europa.eu/pl/notice/-/detail/834737-2026): not a fit, scored 50

Wykonanie aktualizacji dokumentacji projektowo-kosztorysowej remontu elewacji i dachu oraz uzupełnienie dokumentacji o projekt ocieplenia dachu i wykonania izolacji ścian fundamentowych budynku przy Al. Ujazdowskich 19 w Warszawie wraz z pełnieniem nadzorów autorskich w trakcie wykonywania robót budowlanych realizowanych zgodnie z wykonaną dokumentacją

- **Label:** Design for renovating a building in Warsaw. Its main category is the same as for many water projects.
- **Claude:** Design of facade and roof renovation, insulation and author's supervision is work the office does. The building is in Warsaw (PL911), outside its provinces, and it is a listed monument requiring a conservator, so this is a possible but weak fit.

## All scores

| Notice | Label | Score | Right |
| --- | --- | --- | --- |
| [744776-2026](https://ted.europa.eu/pl/notice/-/detail/744776-2026) | Good fit | 88 | yes |
| [753387-2026](https://ted.europa.eu/pl/notice/-/detail/753387-2026) | Good fit | 88 | yes |
| [754432-2026](https://ted.europa.eu/pl/notice/-/detail/754432-2026) | Good fit | 88 | yes |
| [775078-2026](https://ted.europa.eu/pl/notice/-/detail/775078-2026) | Good fit | 88 | yes |
| [819420-2026](https://ted.europa.eu/pl/notice/-/detail/819420-2026) | Good fit | 90 | yes |
| [818488-2026](https://ted.europa.eu/pl/notice/-/detail/818488-2026) | Good fit | 90 | yes |
| [844691-2026](https://ted.europa.eu/pl/notice/-/detail/844691-2026) | Good fit | 88 | yes |
| [850027-2026](https://ted.europa.eu/pl/notice/-/detail/850027-2026) | Good fit | 88 | yes |
| [851976-2026](https://ted.europa.eu/pl/notice/-/detail/851976-2026) | Good fit | 90 | yes |
| [852398-2026](https://ted.europa.eu/pl/notice/-/detail/852398-2026) | Good fit | 88 | yes |
| [839285-2026](https://ted.europa.eu/pl/notice/-/detail/839285-2026) | Possible fit | 62 | yes |
| [849859-2026](https://ted.europa.eu/pl/notice/-/detail/849859-2026) | Possible fit | 65 | yes |
| [791593-2026](https://ted.europa.eu/pl/notice/-/detail/791593-2026) | Possible fit | 60 | yes |
| [808350-2026](https://ted.europa.eu/pl/notice/-/detail/808350-2026) | Possible fit | 65 | yes |
| [835340-2026](https://ted.europa.eu/pl/notice/-/detail/835340-2026) | Possible fit | 55 | yes |
| [756038-2026](https://ted.europa.eu/pl/notice/-/detail/756038-2026) | Possible fit | 55 | yes |
| [779647-2026](https://ted.europa.eu/pl/notice/-/detail/779647-2026) | Possible fit | 45 | yes |
| [782016-2026](https://ted.europa.eu/pl/notice/-/detail/782016-2026) | Possible fit | 45 | yes |
| [838434-2026](https://ted.europa.eu/pl/notice/-/detail/838434-2026) | Possible fit | 50 | yes |
| [829250-2026](https://ted.europa.eu/pl/notice/-/detail/829250-2026) | Possible fit | 45 | yes |
| [782580-2026](https://ted.europa.eu/pl/notice/-/detail/782580-2026) | Not a fit | 15 | yes |
| [801512-2026](https://ted.europa.eu/pl/notice/-/detail/801512-2026) | Not a fit | 22 | yes |
| [792786-2026](https://ted.europa.eu/pl/notice/-/detail/792786-2026) | Not a fit | 25 | yes |
| [796414-2026](https://ted.europa.eu/pl/notice/-/detail/796414-2026) | Not a fit | 15 | yes |
| [825477-2026](https://ted.europa.eu/pl/notice/-/detail/825477-2026) | Not a fit | 45 | no |
| [804140-2026](https://ted.europa.eu/pl/notice/-/detail/804140-2026) | Not a fit | 22 | yes |
| [819131-2026](https://ted.europa.eu/pl/notice/-/detail/819131-2026) | Not a fit | 74 | no |
| [834737-2026](https://ted.europa.eu/pl/notice/-/detail/834737-2026) | Not a fit | 50 | no |
| [764544-2026](https://ted.europa.eu/pl/notice/-/detail/764544-2026) | Not a fit | 8 | yes |
| [778958-2026](https://ted.europa.eu/pl/notice/-/detail/778958-2026) | Not a fit | 8 | yes |
