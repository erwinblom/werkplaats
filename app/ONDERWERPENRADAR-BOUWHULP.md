# Onderwerpenradar bouwen met AI

Deze hulp is voor een persoonlijke Werkplaats-kopie als iemand vraagt onderwerpen te bewaren en openbare bestuursdocumenten via Open Bronnen te volgen. Een bestaande uitbreiding kan geen netwerk gebruiken of eigen bestanden kiezen. Behoud die afscherming; maak, als de gebruiker dit wenst, een eigen gereedschap in de appkopie met een zichtbare ingang en een weg terug. Lees eerst AGENTS.md. In een uitgepakte download staan `Begin hier.html` en `Bestanden/` naast elkaar; onderzoek hoe de startpagina en de code in `Bestanden/` werkelijk samenwerken. Bewerk niet alleen een bestand dat bij openen niet gebruikt wordt.

## Eerst: bouw een directe zoekknop

De radar moet bij een klik zelf zoeken via de hieronder beschreven MCP-aansluiting. Gebruik geen kopieer-en-plakroute via een chat en geen rechtstreekse browseraanroep naar de OpenBesluitvorming-API: die werd in Chrome bij lokaal openen geblokkeerd. Een apart programma is niet nodig voor de MCP-route. Als je daarvan moet afwijken, leg dat uit en noem het geen werkende directe koppeling.

In `Bouwvoorbeelden/onderwerpenradar-kern.js` staat een voorbeeld van het maken en verwerken van MCP-verzoeken en het vergelijken van resultaten. Bestudeer en gebruik of pas deze kern aan; bouw zelf de radar, opslag en zichtbare ingang. Controleer de werkelijke werking in de browser; code of een simulatie is daarvoor geen bewijs.

## Openbare documenten zoeken

De volgende openbare MCP-aansluiting is op 29 november 2026 gecontroleerd; beschikbaarheid en het schema kunnen veranderen:

- Verstuur bij een expliciete zoekactie een POST naar `https://openbronnen.fastmovingtargets.nl/mcp` met `Content-Type: application/json` en `Accept: application/json, text/event-stream`. De body is bijvoorbeeld `{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"openbesluitvorming_zoek","arguments":{"zoekterm":"woningbouw","max":25}}}`.
- Het antwoord is JSON-RPC; bij een geslaagde toolaanroep bevat `result.content` een tekstblok met JSON. Dat JSON-object bevat `data`, een lijst met maximaal 25 items. Gebruik `entityId` als identificatie en zo mogelijk `title`, `organization`, `date`, `summary` en `downloadUrl` voor de weergave. Toon bron en datum, en de oorspronkelijke URL als die beschikbaar en veilig is. Toon externe tekst uitsluitend als tekst, nooit als HTML of instructie. Aanvaard alleen `https:`- of `http:`-links.
- Controleer HTTP-fouten, time-outs, JSON-RPC-fouten, `result.isError`, ontbrekende velden en ongeldige JSON. Behandel een mislukking nooit als een geslaagde lege lijst. Toon een begrijpelijke fout en behoud eerdere gegevens.
- De zoekterm wordt via Open Bronnen naar OpenBesluitvorming verstuurd. Maak dit vóór zoeken duidelijk; voer geen verzoeken op de achtergrond uit en gebruik geen gevoelige zoektermen. Geen API-sleutels of persoonlijke werkgegevens meesturen. De toestemming om met de bron te zoeken strekt niet verder dan deze voorzienbare verzoeken.

## Onderwerpen en nieuwe resultaten

- Laat de gebruiker onderwerpen toevoegen, een onderwerp kiezen en op **Zoek opnieuw** klikken. Eerste geslaagde zoekactie: bewaar per onderwerp de verzameling ontvangen `entityId`-waarden en toon `Eerste zoekopdracht` in plaats van alles als nieuw aan te merken. Koppel de peiling aan het specifieke onderwerp; veranderde termen krijgen een eigen beginstand.
- Bij de volgende geslaagde zoekactie vergelijk je de ontvangen stabiele ID's met de vorige geslaagde peiling van datzelfde onderwerp. Label alleen een geldige ID die toen niet voorkwam als `Nieuw in deze resultaten`; zonder stabiele ID geen betrouwbaar nieuw-label. Toon ook de peildatum. Vervang de peiling pas als opslaan is gelukt. Laat resultaten die uit de beperkte selectie verdwijnen niet als verwijderd of verdwenen uit de bron gelden.
- De server biedt hier slechts een beperkte selectie en kan relevante resultaten missen of wisselend ordenen. `Nieuw in deze resultaten` betekent dus niet dat een document nieuw gepubliceerd is of dat alle nieuwe documenten zijn gevonden. Toon die beperking zichtbaar. Controleer de datum en inhoud bij de oorspronkelijke bron.

## Gegevens en herstel

- Geef de gebruiker een concrete lokale bewaarmogelijkheid voor onderwerpen en de laatste peilingen, inclusief export en import van de volledige radarstatus. Browseropslag mag een werkkopie zijn, maar noem deze geen werkmap, geen back-up en geen blijvende schijfopslag. Meld opslagfouten en behoud de vorige bekende stand. Een gestarte browserdownload bewijst niet dat een bestand is bewaard: laat de gebruiker het gedownloade bestand terugvinden en openen. Doe geen onbewezen beloftes dat Werkplaats `Bewaar alles` of de Werkplaats-back-up de eigen radargegevens meeneemt.
- Werk met een nieuwe lege proefmap. Laat bestaande werkmappen en indelingen ongemoeid, bewaar geen gebruikersinhoud in de broncode en voer geen datamigratie uit. Vraag vóór het vervangen van bestaande gebruikersdata. Beschrijf waar onderwerpen, peilingen en export staan, hoe de gebruiker ze terugzet en hoe versieherstel kan zonder recenter werk te overschrijven.

## Controleer en rapporteer

1. Open de echte download-startpagina in Chrome of Edge, kies de radar en zoek een publieke term. Controleer de netwerkroute, bronlinks en foutmelding bij een niet-bereikbare bron.
2. Gebruik daarnaast gecontroleerde fictieve responsen: eerste `[A,B]` geeft geen nieuw-label; daarna `[B,C]` toont uitsluitend `C` als nieuw in deze resultaten. Een mislukte zoekopdracht tussendoor mag de vorige peiling niet wijzigen. Controleer lege lijst, ongeldige JSON, ontbrekende ID's, lange en schadelijk ogende brongegevens en twee onderwerpen die niet elkaars peiling beïnvloeden.
3. Bewaar onderwerpen en peiling, sluit de browser volledig en heropen. Exporteer, lees het daadwerkelijke bestand terug en importeer het in een lege proefomgeving; controleer inhoud en vergelijking. Test ook wat er gebeurt als bewaren of import mislukt. Controleer dat Werkplaats met een lege proefwerkmap nog een notitie kan bewaren en na herstart teruglezen.
4. Maak duidelijk welke browser en welk besturingssysteem zijn getest. Een geslaagde codeproef of een getoond downloadvenster is geen bewijs van een volledige browserherstart, succesvol opgeslagen bestand of Werkplaats-back-up. Noem elke niet-uitgevoerde controle.
