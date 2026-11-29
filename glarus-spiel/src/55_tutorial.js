// ---------- tutorial: learn by doing, one task at a time ----------
const TUTORIAL = (() => {
  const keys = (desk, touch) => () => Render.touchDevice ? touch : desk;
  return [
    { id: 'walk', text: keys('Geh ein paar Schritte: <b>Pfeile</b> oder <b>WASD</b>.', 'Geh ein paar Schritte: <b>Daumen links</b> auf dem Bildschirm schieben.') },
    { id: 'enter', text: keys('Geh zum roten Auto und drück <b>E</b>.', 'Geh zum roten Auto und tippe <b>Ein/Aus</b>.') },
    { id: 'drive', text: keys('Fahr zum <b>gelben Kreis</b> und halte dort an. <b>Pfeil hoch</b> gibt Gas, <b>runter</b> bremst.', 'Fahr zum <b>gelben Kreis</b> und halte dort. Schieb den Daumen <b>dorthin, wohin du willst</b>. <b>Bremse</b> stoppt.') },
    { id: 'turbo', text: keys('Halte <b>Shift</b> für den Turbo.', 'Halte den grünen Knopf <b>Turbo</b>.') },
    { id: 'drift', text: keys('Driften: in voller Fahrt lenken und die <b>Leertaste</b> halten.', 'Driften: in voller Fahrt lenken und <b>Drift</b> halten.') },
    { id: 'map', text: keys('Drück <b>M</b> für die Karte und klicke ein Ziel an.', '<b>Tippe auf das runde Radar</b> und dann auf ein Ziel.') },
    { id: 'exit', text: keys('Halte an und steig mit <b>E</b> wieder aus.', 'Halte an und tippe <b>Ein/Aus</b> zum Aussteigen.') },
  ];
})();
