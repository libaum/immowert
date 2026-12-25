// Amtliche Tabellen. Originale in quellen/, Abgleich mit: node tests/pruefe_tabellen.mjs
import JAHRE from './jahreswerte.json' with {type:'json'};

// Baupreisindex je Jahr des Stichtags: [Gebäudearten 1.01 bis 5.1, Gebäudearten 5.2 bis 18.2]
export const IDX=Object.fromEntries(Object.entries(JAHRE).map(([j,w])=>[j,[w.baupreisindex.wohnen,w.baupreisindex.uebrige]]));
export const LETZTES_JAHR=Math.max(...Object.keys(IDX));
// Verbraucherpreisindex je Jahr des Stichtags: [Oktober 2001, Oktober des Vorjahres], gleiche Basis
export const VPI=Object.fromEntries(Object.entries(JAHRE).map(([j,w])=>[j,[w.verbraucherpreisindex.oktober2001,w.verbraucherpreisindex.oktoberVorjahr]]));
// 0 für Wohngebäude (1.01 bis 5.1), 1 für alle übrigen (auch Garagen)
export const gruppe=c=>+!(parseInt(c)<5||c==='5.1');
// Anlage 24: Regelherstellungskosten je Standardstufe 1 bis 5
export const RHK={};`1.01 655 725 835 1005 1260
1.011 688 761 877 1055 1323
2.01 615 685 785 945 1180
3.01 575 640 735 885 1105
1.02 545 605 695 840 1050
1.021 572 635 730 882 1103
2.02 515 570 655 790 985
3.02 480 535 615 740 925
1.03 705 785 900 1085 1360
1.031 740 824 945 1139 1428
2.03 665 735 845 1020 1275
3.03 620 690 795 955 1195
1.11 655 725 835 1005 1260
1.111 688 761 877 1055 1323
2.11 615 685 785 945 1180
3.11 575 640 735 885 1105
1.12 570 635 730 880 1100
1.121 599 667 767 924 1155
2.12 535 595 685 825 1035
3.12 505 560 640 775 965
1.13 665 740 850 1025 1285
1.131 698 777 893 1076 1349
2.13 625 695 800 965 1205
3.13 585 650 750 905 1130
1.21 790 875 1005 1215 1515
1.211 830 919 1055 1276 1591
2.21 740 825 945 1140 1425
3.21 695 770 885 1065 1335
1.22 585 650 745 900 1125
1.221 614 683 782 945 1181
2.22 550 610 700 845 1055
3.22 515 570 655 790 990
1.23 920 1025 1180 1420 1775
1.231 966 1076 1239 1491 1864
2.23 865 965 1105 1335 1670
3.23 810 900 1035 1250 1560
1.31 720 800 920 1105 1385
1.311 756 840 966 1160 1454
2.31 675 750 865 1040 1300
3.31 635 705 810 975 1215
1.32 620 690 790 955 1190
1.321 651 725 830 1003 1250
2.32 580 645 745 895 1120
3.32 545 605 695 840 1050
1.33 785 870 1000 1205 1510
1.331 824 914 1050 1265 1586
2.33 735 820 940 1135 1415
3.33 690 765 880 1060 1325
4.1 650 720 825 985 1190
4.2 600 665 765 915 1105
4.3 590 655 755 900 1090
5.1 605 675 860 1085 1375
5.2 625 695 890 1375 1720
5.3 655 730 930 1520 1900
6.1 735 815 1040 1685 1900
7.1 795 885 1130 1425 1905
7.2 955 1060 1355 1595 2085
8.1 915 1020 1300 1495 1900
8.2 1020 1135 1450 1670 2120
8.3 1115 1240 1585 1820 2315
9.1 705 785 1000 1225 1425
9.2 825 915 1170 1435 1665
10.1 1210 1345 1720 2080 2765
10.2 1115 1240 1585 1945 2255
11.1 975 1085 1385 1805 2595
12.1 930 1035 1320 1670 1955
12.2 1050 1165 1490 1775 2070
12.3 710 790 1010 1190 1555
12.4 1725 1920 2450 2985 3840
13.1 510 565 720 870 1020
13.2 930 1035 1320 1585 1850
13.3 665 735 940 1240 1480
14.1 245 245 245 485 780
14.2 480 480 480 655 780
14.3 560 560 560 715 850
14.4 530 530 530 680 810
14.5 190 190 190 190 190
15.1 685 760 970 1165 1430
15.2 640 715 910 1090 1340
15.3 435 485 620 860 1070
15.4 670 745 950 1155 1440
15.5 495 550 700 965 1260
16.1 245 275 350 490 640
16.2 390 430 550 690 880
16.3 625 695 890 1095 1340
17.1 1325 1475 1880 2295 2670
17.2 1460 1620 2070 2625 3680
17.3 1185 1315 1510 2060 2335
17.4 1035 1150 1320 1490 1720
18.1 235 235 235 260 310
18.2 245 245 245 270 350`.split('\n').forEach(z=>{const[c,...w]=z.split(' ');RHK[c]=w.map(Number)});
export const gnd=c=>{const h=parseInt(c);if(h<5||c==='5.1')return 80;return{'13.2':50,'14.1':60}[c]||{5:60,6:60,7:40,8:50,9:50,10:40,11:40,12:40,13:30,14:40,15:40,16:40,17:70,18:30}[h]};
export const WA={b:[30,60,120,180,250,350,500,1000],v:[50000,100000,150000,200000,300000,400000,500000],w:[[1.4,1.5,1.6,1.7,1.7,1.7,1.8,1.8],[1.2,1.3,1.4,1.4,1.5,1.5,1.6,1.7],[1,1.1,1.3,1.3,1.3,1.4,1.5,1.6],[.9,1,1.2,1.2,1.3,1.4,1.5,1.6],[.9,1,1.1,1.1,1.2,1.3,1.4,1.5],[.8,.9,1,1.1,1.2,1.3,1.4,1.5],[.8,.9,1,1,1.1,1.2,1.3,1.4]]};
export const WB={b:[50,150,400],v:[500000,750000,1e6,1.5e6,2e6,3e6],w:[[.8,.9,1],[.8,.9,1],[.7,.8,.9],[.7,.8,.9],[.7,.8,.8],[.7,.7,.7]]};
// Verlängerte Restnutzungsdauer: [Startalter, ab 14 Punkten, ab 18 Punkten], Schritte zu 5 Jahren
export const MOD={80:[10,[70,66,63,60,58,56,53,52,50,48,47,46,45,44,44],[71,69,68,66,64,63,62,61,60,59,58,57,57,56,56]],
70:[10,[60,57,54,51,49,47,45,43,42,41,40,39,38],[62,60,58,57,55,54,53,52,51,50,50,49,49]],
60:[10,[50,47,45,42,40,38,37,35,34,33,33],[52,51,49,48,46,45,44,43,43,42,42]],
50:[10,[41,38,36,33,32,30,29,28,27],[43,41,40,39,38,37,36,35,35]],
40:[5,[35,32,29,27,25,23,22,22],[36,34,32,31,30,29,28,28]],
30:[5,[25,22,20,18,17,16],[26,25,23,22,21,21]]};
export const GAR={fertig:['14.1',245],massiv:['14.1',485],gehoben:['14.1',780],tief:['14.3',560],tief4:['14.3',715],tief5:['14.3',850],carport:['14.5',190]};
export const PARTS=[
['Außenwände',23,['Fachwerk oder Ziegel, kaum Wärmeschutz (vor ca. 1980)','Verputztes Mauerwerk, Wärmeschutz veraltet (vor ca. 1995)','Edelputz oder Wärmedämmverbundsystem (nach ca. 1995)','Verblendmauerwerk oder Vorhangfassade, gut gedämmt (nach ca. 2005)','Aufwendige Fassade, Naturstein, Passivhaus-Dämmung']],
['Dach',15,['Pappe oder Faserzementplatten, kaum Dämmung','Einfache Dachsteine oder Ziegel, Dämmung veraltet (vor ca. 1995)','Beschichtete Dachsteine oder Folie, gedämmt (nach ca. 1995)','Glasierte Ziegel, Aufsparrendämmung (nach ca. 2005)','Schiefer, Kupfer oder Gründach, Passivhaus-Dämmung']],
['Fenster und Außentüren',11,['Einfachverglasung, einfache Holztüren','Zweifachverglasung (vor ca. 1995)','Zweifachverglasung (nach ca. 1995), Rollläden von Hand','Dreifachverglasung, elektrische Rollläden','Große feste Glasflächen, Spezialglas, hochwertige Türen']],
['Innenwände und Türen',11,['Fachwerk, einfacher Putz, gestrichene Türen','Massive tragende Wände, Gipskarton, leichte Türen','Massive Wände, schwere Türen, Holzzargen','Sichtmauerwerk, Massivholz- oder Glastüren','Gestaltete Wände, raumhohe Türen, Edelholz']],
['Decken und Treppen',11,['Holzbalkendecken ohne Füllung, einfache Holztreppe','Holzbalkendecken mit Füllung, einfache Treppe','Betondecken mit Schallschutz, Stahlbetontreppe','Größere Spannweiten, verkleidete Decken','Vertäfelte Decken, breite hochwertige Treppenanlage']],
['Fußböden',5,['Ohne Belag','Einfaches Linoleum, Teppich, Laminat oder PVC','Bessere Beläge, Fliesen, Kunststein','Naturstein, Fertigparkett, hochwertige Fliesen','Hochwertiges Parkett, Edelholz, Naturstein']],
['Bad und Sanitär',9,['Einfaches Bad, Leitungen auf Putz','Ein Bad mit Dusche oder Wanne, einfache Fliesen','Dusche und Wanne, raumhoch gefliest','Ein bis zwei Bäder, Gäste-WC, bodengleiche Dusche','Mehrere große, hochwertige Bäder']],
['Heizung',9,['Einzelöfen, Schwerkraftheizung','Einfache Zentralheizung, Gasthermen, Nachtstrom','Zentralheizung mit Niedertemperatur- oder Brennwertkessel','Fußbodenheizung, Solar für Warmwasser','Wärmepumpe, Blockheizkraftwerk, Solar für Heizung']],
['Sonstige Technik',6,['Sehr wenige Steckdosen, Leitungen auf Putz','Wenige Steckdosen und Sicherungen','Zeitgemäße Anzahl Steckdosen, Unterverteilung','Viele Steckdosen, dezentrale Lüftung, LAN','Alarmanlage, Klimaanlage, zentrale Lüftung, Bussystem']]];
export const MODS=[['Dach erneuert und besser gedämmt',4],['Außenwände gedämmt',4],['Fenster und Außentüren',2],['Leitungen (Strom, Gas, Wasser, Abwasser)',2],['Heizungsanlage',2],['Bäder',2],['Innenausbau (Decken, Böden, Treppen)',2],['Grundriss wesentlich verbessert',2]];
// Anlage 23: Basiswerte der Bewirtschaftungskosten in Euro und Prozentsätze vom Rohertrag
export const BWK={verwWohnung:230,verwPlatz:30,instM2:9,instPlatz:68,ausfallWohnen:2,verwGewerbe:3,ausfallGewerbe:4};
// Anlage 23: Anteil der Instandhaltungskosten je m² Nutzfläche in Prozent
export const instAnteil=c=>({13:50,15:30,16:30,18:30})[parseInt(c)]??100;
// § 188 Abs. 2 Satz 2: Liegenschaftszinssätze in Prozent
export const ZINS={miet:3.5,gemischt50:4.5,gemischt100:5,geschaeft:6};
