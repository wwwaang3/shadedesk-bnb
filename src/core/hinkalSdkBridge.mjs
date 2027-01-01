import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pkgDir = path.resolve(__dirname, '../../node_modules/@hinkal/common');

export function loadHinkalCommonBsc() {
  const pkg = JSON.parse(readFileSync(path.join(pkgDir, 'package.json'), 'utf8'));
  const rootExports = require(path.join(pkgDir, 'index.cjs'));
  const chains = require(path.join(pkgDir, 'common/src/constants/chains.constants.cjs'));
  const bnbDeploy = require(path.join(pkgDir, 'common/src/constants/deploy-data/deploy-data-bnbMainnet.json.cjs')).default;
  const serverUrls = require(path.join(pkgDir, 'common/src/API/getServerURL.cjs'));
  const bscEntry = chains.networkRegistry?.[chains.chainIds?.bnbMainnet];
  if (!bscEntry || !bscEntry.contractData || !bnbDeploy || typeof bnbDeploy !== 'object') {
    throw new Error('Unexpected @hinkal/common BSC registry layout');
  }
  const hinkalAbi = Array.isArray(bscEntry.contractData.hinkalABI) ? bscEntry.contractData.hinkalABI : [];
  const helperAbi = Array.isArray(bscEntry.contractData.hinkalHelperABI) ? bscEntry.contractData.hinkalHelperABI : [];
  return {
    packageName: pkg.name,
    packageVersion: pkg.version,
    topLevelExports: Object.keys(rootExports),
    supportedChains: chains.HINKAL_SUPPORTED_CHAINS,
    bnbChainId: chains.chainIds.bnbMainnet,
    networkName: bscEntry.name,
    defaultRpcUrl: bscEntry.rpcUrl,
    serverUrl: serverUrls.SERVER_URL,
    contracts: bnbDeploy,
    hinkalAbiFunctions: hinkalAbi
      .filter((x) => typeof x === 'string' && x.startsWith('function ')),
    hinkalHelperAbiFunctions: helperAbi
      .filter((x) => typeof x === 'string' && x.startsWith('function ')),
  };
}
