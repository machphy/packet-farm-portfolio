import snapshot from "@/data/repos.json";

export type Repo = {
  name: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  url: string;
  homepage: string | null;
  updated: string;
  topics: string[];
};

/** Live repos from GitHub (re-fetched hourly), falling back to the committed snapshot. */
export async function getRepos(): Promise<Repo[]> {
  try {
    const headers: Record<string, string> = { Accept: "application/vnd.github+json" };
    if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    const res = await fetch("https://api.github.com/users/machphy/repos?per_page=100&sort=pushed", {
      headers,
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(String(res.status));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any[] = await res.json();
    const repos = data
      .filter((r) => !r.fork)
      .map((r) => ({
        name: r.name,
        description: r.description,
        language: r.language,
        stars: r.stargazers_count,
        forks: r.forks_count,
        url: r.html_url,
        homepage: r.homepage,
        updated: r.pushed_at,
        topics: r.topics ?? [],
      }));
    return repos.length ? repos : (snapshot as Repo[]);
  } catch {
    return snapshot as Repo[];
  }
}
