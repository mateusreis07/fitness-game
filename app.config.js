// Variantes do app. O "preview" (APK que funciona sem o computador) usa outro pacote, nome e
// esquema de link, para ficar instalado ao lado do APK de desenvolvimento sem substituí-lo.
// A variante vem de APP_VARIANT, definida no perfil "preview" do eas.json.
module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== 'preview') return config;
  return {
    ...config,
    name: 'Fitness Fashion (teste)',
    scheme: 'fitnessfashiongame-teste',
    ios: { ...config.ios, bundleIdentifier: `${config.ios.bundleIdentifier}.teste` },
    android: { ...config.android, package: `${config.android.package}.teste` },
  };
};
