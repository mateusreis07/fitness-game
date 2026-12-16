// Permite importar modelos 3D (.glb) com require().
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb');

// O @react-three/fiber usa require('three'), que no celular cai no three.cjs: ele chama
// process.emitWarning (não existe no React Native) e ainda criaria uma segunda cópia do three.
// Sempre usar a versão ESM, a mesma que o nosso código importa.
const threeModule = path.resolve(__dirname, 'node_modules/three/build/three.module.js');
const resolverPadrao = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') {
    return { type: 'sourceFile', filePath: threeModule };
  }
  return (resolverPadrao ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
