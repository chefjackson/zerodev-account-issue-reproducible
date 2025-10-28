import { getEntryPoint } from '@zerodev/sdk/constants';
import { toKernelSmartAccount } from 'permissionless/accounts';
import { createPublicClient, type Hex, http } from 'viem';
import { createBundlerClient } from 'viem/account-abstraction';
import { privateKeyToAccount } from 'viem/accounts';
import { bscTestnet, baseSepolia } from 'viem/chains';

const BUNDLER_URL = process.env.BUNDLER_URL;
const rpcUrl = process.env.RPC_URL;
const privateKey = process.env.SIGNER as Hex;

if (!rpcUrl) throw new Error('RPC_URL is required');
if (!privateKey) throw new Error('SIGNER is required');
if (!BUNDLER_URL) throw new Error('BUNDLER_URL is required');

const chain = bscTestnet;
// const chain = baseSepolia;
export const entryPointVersion = '0.7';
export const entryPoint = getEntryPoint(entryPointVersion);

let smartAccountClient: ReturnType<typeof createBundlerClient> | null = null;

const publicClient = createPublicClient({
  transport: http(rpcUrl),
  chain,
});

async function getZerodevClient() {
  if (smartAccountClient) {
    return smartAccountClient;
  }

  const signer = privateKeyToAccount(privateKey);

  const account = await toKernelSmartAccount({
    client: publicClient,
    owners: [signer],
    entryPoint: {
      address: entryPoint.address,
      version: entryPointVersion,
    },
    version: '0.3.3',
    useMetaFactory: 'optional',
  });
  console.log('-> Account address', account.address);

  // Construct a Kernel account client
  smartAccountClient = createBundlerClient({
    account,
    transport: http(BUNDLER_URL),
    // Required - the public client
    client: publicClient,
  });

  return smartAccountClient;
}

getZerodevClient().then(async (client) => {
  console.log('-> Zerodev client initialized, address:', client.account?.address);
  const nonces = await Promise.all([
    client.account?.getNonce({ key: 1n }),
    client.account?.getNonce({ key: 2n }),
  ]);
  console.log('-> Nonce for key 1:', nonces[0]);
  console.log('-> Nonce for key 2:', nonces[1]);
  console.log('-> Nonce equality check:', nonces[0] === nonces[1]);
}).catch((error) => {
  console.error(error);
  process.exit(1);
});
