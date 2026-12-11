// Geometry and timing shared by the gallery layout, input and motion.
export const settings = {
  tabletWidth: 690, desktopWidth: 1060,
  phoneSlots: 1, tabletSlots: 2, desktopSlots: 3,
  coverHeightRatio: .54, maxWidth: 365, phoneWidthRatio: .68,
  stageWidthRatio: .84, gapRatio: .038, minGap: 19, maxGap: 60,
  visibilityStep: .5, horizontalMs: 510, sectionMs: 580, focusMs: 310, fogMs: 940,
  focusScale: 1.018, focusLift: 5, shadowOpacity: .27, glowOpacity: .72,
  eyeSize: 46, eyeOpacity: .6, eyeBottom: 14, fogSaturation: .72, mistBlur: 22,
  wheelThreshold: 30, wheelQuietMs: 170, swipePixels: 42, axisRatio: 1.14,
  tapTravel: 10, doubleTapMs: 320, doubleTapDistance: 28
};
// Shadow, middle distance, reflected light and warm light sampled by eye from each cover.
export const pigments = {
  winter:['#263245','#485571','#b0b9cd','#b68c7a'],
  fireworks:['#292338','#58485d','#ac8bad','#d4ac76'],
  lantern:['#3e292d','#80534e','#b79679','#d0a077'],
  candle:['#452d39','#815264','#c6a0a1','#e2c0ad'],
  coast:['#23454b','#507a7b','#9dbeb3','#e7cc9e'],
  camp:['#1d2b41','#404e69','#949db8','#b2886a'],
  case:['#303e39','#626e61','#aeb39b','#c3a987']
};
export const roomKeys=['festivals','birthday','travel'];
