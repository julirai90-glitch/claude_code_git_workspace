# Einbetten (iframe)

Im CMS: Block «Kasten» → «Individuelles HTML». Höhe im `style`-Attribut (Purple Hub entfernt Skripte und Styles).

**Chur**

```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/" title="Redaktionsschluss" style="width:100%;height:640px;border:0" allow="fullscreen; gamepad" allowfullscreen loading="lazy"></iframe>
<p><a href="https://julirai90-glitch.github.io/claude_code_git_workspace/chur-spiel/" target="_blank" rel="noopener">Spiel in eigenem Tab öffnen</a></p>
```

**Glarus**

```html
<iframe src="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-spiel/" title="Zigerkurier" style="width:100%;height:640px;border:0" allow="fullscreen; gamepad" allowfullscreen loading="lazy"></iframe>
<p><a href="https://julirai90-glitch.github.io/claude_code_git_workspace/glarus-spiel/" target="_blank" rel="noopener">Spiel in eigenem Tab öffnen</a></p>
```

## Im CMS-Entwurf prüfen (noch nicht getestet)

1. Bleibt `allowfullscreen` erhalten? Dann zeigt das Spiel oben rechts und im Menü einen Vollbildknopf.
   Wird das Attribut entfernt, steht dort stattdessen «In neuem Tab öffnen».
2. Tastatur: Vor dem Fahren einmal ins Spiel klicken.
3. Handy: Das Spiel bietet eingebettet zuerst «Im eigenen Tab spielen» an.
4. Vollbild auf dem iPhone: Nach unserem Kenntnisstand unterstützt Safari das dort nicht; der Link darunter hilft.
