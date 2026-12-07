"use client";

import { useEffect, useState } from "react";

import { EmptyState } from "@/components/app/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Project = { id: string; title: string; description?: string; status: string };

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/projects");
      const data = await response.json();
      if (response.ok && data.ok) setProjects(data.projects ?? []);
      else setError(data.error?.message || "Could not load projects.");
    } catch {
      setError("Could not load projects.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function createProject() {
    setError(null);
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      setError(data.error?.message || "Could not create project.");
      return;
    }
    setTitle("");
    await load();
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-[28px] font-medium tracking-[-0.03em]">My Projects</h1>
      <div className="mt-6 rounded-[16px] border border-[var(--line)] bg-[var(--s2)] p-4">
        <Label htmlFor="title">New project</Label>
        <div className="mt-1 flex gap-2">
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Spring cream campaign"
          />
          <Button onClick={createProject} disabled={title.trim().length < 1}>
            Create
          </Button>
        </div>
        {error ? <p className="mt-2 text-[13px] text-[var(--st-fail)]">{error}</p> : null}
      </div>

      <div className="mt-6">
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : projects.length === 0 ? (
          <EmptyState
            title="Your projects will appear here when you create one."
            description="Projects group Director plans, assets and generations for a campaign."
          />
        ) : (
          <ul className="space-y-2">
            {projects.map((project) => (
              <li
                key={project.id}
                className="rounded-[14px] border border-[var(--line)] bg-[var(--s2)] px-4 py-3"
              >
                <p className="font-medium">{project.title}</p>
                <p className="text-[12px] text-faint">{project.status}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
