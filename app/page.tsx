import { getRepos } from "@/lib/github";
import HUD from "@/components/HUD";
import FarmScene from "@/components/FarmScene";
import SecurityGate from "@/components/SecurityGate";
import FarmLife from "@/components/FarmLife";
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
      <SecurityGate />
      <HUD repoCount={repos.length} stars={stars} />
      <main>
        <FarmScene />
        <Farmhouse />
        <FarmLife variant={0} />
        <Seasons />
        <FarmLife variant={1} />
        <Fields />
        <FarmLife variant={2} />
        <NetworkLab />
        <FarmLife variant={3} />
        <Harvest repos={repos} />
        <FarmLife variant={4} />
        <Trophies />
        <FarmLife variant={0} />
        <Mailbox />
      </main>
      <footer className="footer">
        <div className="footer-soil" aria-hidden />
        <p>
          🌾 Packet Farm, grown by <b>Rajeev Kr Sharma</b> · Next.js · no cookies, no trackers
        </p>
        <p className="mono dim">
          $ echo &quot;thanks for visiting the farm&quot; | nc farm.local 443
        </p>
      </footer>
    </>
  );
}
