import { BlockList, isIP } from "node:net";

const reserved4 = new BlockList();
for (const range of [
  "0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16", "172.16.0.0/12", "192.0.0.0/24",
  "192.0.2.0/24", "192.88.99.0/24", "192.168.0.0/16", "198.18.0.0/15", "198.51.100.0/24", "203.0.113.0/24",
  "224.0.0.0/4", "240.0.0.0/4",
]) {
  const [network, prefix] = range.split("/");
  reserved4.addSubnet(network!, Number(prefix), "ipv4");
}

// IPv6 publik hanya 2000::/3; di dalamnya masih ada blok khusus dan terowongan yang dapat memuat alamat IPv4 privat.
const global6 = new BlockList();
global6.addSubnet("2000::", 3, "ipv6");
const reserved6 = new BlockList();
reserved6.addSubnet("2001::", 23, "ipv6");
reserved6.addSubnet("2001:db8::", 32, "ipv6");
reserved6.addSubnet("2002::", 16, "ipv6");
reserved6.addSubnet("3fff::", 20, "ipv6");

export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !reserved4.check(address, "ipv4");
  return family === 6 && global6.check(address, "ipv6") && !reserved6.check(address, "ipv6");
}
