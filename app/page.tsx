import { getRepos } from "@/lib/github";
import HUD from "@/components/HUD";
import FarmScene from "@/components/FarmScene";
import SecurityGate from "@/components/SecurityGate";
import Farm3DLoader from "@/components/Farm3DLoader";
import FarmLife from "@/components/FarmLife";
import Farmhouse from "@/components/Farmhouse";
import Seasons from "@/components/Seasons";
import SeedStore from "@/components/SeedStore";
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
      <Farm3DLoader />
      <div id="drive-hud" className="drive-hud" data-show="0" aria-hidden>
        <span className="dh-icon">🚜</span>
        <span className="dh-text">
          <b>Next stop</b>
          <small>odometer 0.00 km</small>
        </span>
        <i>0 m</i>
      </div>
      <div id="journey-pop" className="journey-pop" data-show="0" aria-hidden>
        <span className="jp-icon">🎓</span>
        <span className="jp-text">
          <small>journey</small>
          <b>ITM GIDA</b>
          <p>where the journey started</p>
        </span>
      </div>
      <HUD repoCount={repos.length} stars={stars} />
      <main>
        <FarmScene />
        <Farmhouse />
        <FarmLife variant={0} />
        <Seasons />
        <FarmLife variant={1} />
        <SeedStore />
        <FarmLife variant={2} />
        <Harvest repos={repos} />
        <FarmLife variant={4} />
        <Trophies />
        <FarmLife variant={3} />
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
