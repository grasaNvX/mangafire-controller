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

Pentru remapare, apasă iconița extensiei sau intră în **Detalii → Opțiuni extensie**. Poți alege butonul din listă sau îl poți detecta prin apăsare. La o suprapunere, comenzile fac schimb. Derularea și zoomul se repetă doar după 420 ms. Schimbarea capitolului nu se repetă cât ții butonul apăsat.

Dacă butoanele nu corespund, folosește **Detectează**. Dacă site-ul își schimbă cititorul, navigarea între capitole depinde de butoanele de navigare pe care le expune pagina. Testele automate nu înlocuiesc proba cu controllerul tău fizic.

Teste: `node --test controls.test.cjs`.
