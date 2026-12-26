import { getRepos } from "@/lib/github";
import HUD from "@/components/HUD";
import FarmScene from "@/components/FarmScene";
import OsiClick from "@/components/OsiClick";
import Farmhouse from "@/components/Farmhouse";
import Seasons from "@/components/Seasons";
import Fields from "@/components/Fields";
import NetworkLab from "@/components/NetworkLab";
import Harvest from "@/components/Harvest";
import Trophies from "@/components/Trophies";
import Mailbox from "@/components/Mailbox";

export const revalidate = 3600;

export default async function Home() {
  const repos = await getRepos();
  const stars = repos.reduce((s, r) => s + r.stars, 0);

  return (
    <>
      <OsiClick />
      <HUD repoCount={repos.length} stars={stars} />
      <main>
        <FarmScene />
        <Farmhouse />
        <Seasons />
        <Fields />
        <NetworkLab />
        <Harvest repos={repos} />
        <Trophies />
        <Mailbox />
      </main>
      <footer className="footer">
        <div className="footer-soil" aria-hidden />
        <p>
          🌾 Packet Farm, grown by <b>Rajeev Kr Sharma</b> · Next.js · no cookies, no trackers
        </p>
        <p className="mono dim">
          $ echo &quot;thanks for visiting&quot; | nc farm.local 443 &nbsp;·&nbsp; click anywhere to send a packet ↓ L7→L1
        </p>
      </footer>
    </>
  );
}
