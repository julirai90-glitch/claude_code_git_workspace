# Glarner Verkehr – Embeds (Stand 22.12.2026)

Südostschweiz-CMS: Kasten → «Individuelles HTML». Skripte und `<style>` werden entfernt, nur die Höhe im `style` des Iframes bleibt.
Deshalb füllt jede Grafik ihren Rahmen (feste Höhe). Getestet bei 360 und 620 px Breite in einem Test-Browser, **nicht im echten CMS**.
Basis: `https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html`. Diese URLs nicht mehr verschieben.
Alle sieben untereinander zum Ansehen: Basis-URL ohne `?embed=`.
Titel und Abschnittsüberschriften stehen im CMS. Die Quellenzeile steht im Embed (kleine graue Zeile unten, wie bei den Sterbezahlen).

## 1. Staustunden (340 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=staustunden" title="Staustunden auf der Glarner Hauptstrasse 2021 bis 2025" scrolling="no" style="width:100%;height:340px;border:0;display:block"></iframe>
```
## 2. Zubringer und Glarus seit 2016 (340 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=zubringer" title="Fahrzeuge pro Werktag: Zubringer Oberurnen und Glarus seit 2016" scrolling="no" loading="lazy" style="width:100%;height:340px;border:0;display:block"></iframe>
```
## 3. Fahrzeiten zur Stosszeit (400 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=fahrzeiten" title="Fahrzeit zur Stosszeit 2022 und 2024" scrolling="no" loading="lazy" style="width:100%;height:400px;border:0;display:block"></iframe>
```
## 4. Tempo zur Stosszeit (380 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=tempo" title="Tempo im Tagesverlauf bei Glarus" scrolling="no" loading="lazy" style="width:100%;height:380px;border:0;display:block"></iframe>
```
## 5. Tagesverlauf Glarus (410 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=tagesgang" title="Verkehr und Tempo im Tagesverlauf bei Glarus" scrolling="no" loading="lazy" style="width:100%;height:410px;border:0;display:block"></iframe>
```
## 6. Autos und Einwohner seit 2005 (340 px)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=autos" title="Autos und Einwohner im Kanton Glarus seit 2005" scrolling="no" loading="lazy" style="width:100%;height:340px;border:0;display:block"></iframe>
```
## 7. Zeitleiste Umfahrung (1080 px, optional: auf dem Handy sehr lang; bei Breiten unter 350 px kann das Ende abgeschnitten werden)
```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-verkehr/index.html?embed=zeitleiste" title="Umfahrung Näfels und Netstal: Entscheide und Pläne seit 1971" scrolling="no" loading="lazy" style="width:100%;height:1080px;border:0;display:block"></iframe>
```
