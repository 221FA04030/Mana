import { BlockList } from 'node:net';

const inside = new BlockList();
inside.addSubnet('10.0.0.0', 8);
inside.addSubnet('172.16.0.0', 12);
inside.addSubnet('192.168.0.0', 16);
inside.addSubnet('100.64.0.0', 10);
inside.addSubnet('127.0.0.0', 8);
inside.addAddress('::1', 'ipv6');
inside.addSubnet('fc00::', 7, 'ipv6');

function isInside(address) {
  const plain = address.replace(/^::ffff:(?=\d+\.)/i, '');
  return inside.check(plain, plain.includes(':') ? 'ipv6' : 'ipv4');
}

/**
 * Express's "trust proxy" for `count` public proxies. The host's own private addresses do not use up the count:
 * Render passes a request through a changing number of them, and counting them made all visitors share one limit.
 */
export function trustProxies(count) {
  if (!count) return false;
  // Express asks about each address in turn, nearest first, and starts at 0 for every request.
  let left = count;
  return (address, i) => {
    if (i === 0) left = count;
    if (isInside(address)) return true;
    left -= 1;
    return left >= 0;
  };
}
