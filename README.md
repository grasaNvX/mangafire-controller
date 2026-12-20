# MangaFire Controller

Extensie locală pentru browsere Chromium pe Windows (Chrome, Edge, Brave). Folosește Switch Pro Controller în tabul activ al cititorului MangaFire. Nu are cont, telemetrie, apeluri către un server propriu sau permisiuni pentru alte site-uri. Nu modifică Anime Library.

## Instalare

1. Descarcă arhiva și dezarhiveaz-o. Nu muta folderul după instalare.
2. Deschide `chrome://extensions` (Chrome) sau `edge://extensions` (Edge).
3. Activează **Modul pentru dezvoltatori** și alege **Încarcă extensia neîmpachetată** (*Load unpacked*).
4. Selectează folderul care conține `manifest.json`.
5. Conectează controllerul prin USB sau Bluetooth, deschide un capitol pe MangaFire și apasă un buton. Dacă aveai deja capitolul deschis, reîncarcă tabul.

## Comenzi implicite

| Buton | Acțiune |
|---|---|
| D-pad stânga/dreapta | Pagina anterioară/următoare |
| D-pad sus/jos | Derulare sus/jos |
| L/R | Capitolul anterior/următor |
| ZL/ZR | Micșorează/mărește zoomul cititorului |
| A | Resetează zoomul la valoarea implicită |
| B | Comută între o pagină și două pagini |
| + | Intră/iese din ecran complet, ca F11 |
| − | Ascunde/arată interfața MangaFire, ca X |
| Stick drept | Deplasează pagina mărită în modul cu pagini |

Reglează viteza stickului din sliderul din opțiuni; poți și inversa direcția. După conectarea controllerului, lasă stickul drept în centru înainte de prima mișcare. dacă ai folosit deja +, − sau B pentru altceva, comanda existentă rămâne așa cum ai setat-o; configurează noua comandă din opțiuni. Pentru actualizare, înlocuiește fișierele în același folder și dă **Reload** din pagina de extensii, apoi reîncarcă tabul MangaFire.

Pentru remapare, apasă iconița extensiei sau intră în **Detalii → Opțiuni extensie**. Poți alege butonul din listă sau îl poți detecta prin apăsare. La o suprapunere, comenzile fac schimb. Derularea și zoomul se repetă doar după 420 ms. Schimbarea capitolului nu se repetă cât ții butonul apăsat.

Dacă butoanele nu corespund, folosește **Detectează**. Dacă site-ul își schimbă cititorul, navigarea între capitole depinde de butoanele de navigare pe care le expune pagina. Testele automate nu înlocuiesc proba cu controllerul tău fizic.

Teste: `node --test controls.test.cjs`.
