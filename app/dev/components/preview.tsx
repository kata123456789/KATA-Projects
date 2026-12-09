"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input, SearchInput } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Popover } from "@/components/ui/Popover";
import { Checkbox } from "@/components/ui/Checkbox";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { FormField } from "@/components/ui/FormField";
import { PageContainer, Divider } from "@/components/ui/Layout";
import { EmptyState, ErrorState, LoadingSkeleton } from "@/components/ui/States";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/ToastProvider";

export function ComponentPreview() {
  const [choice, setChoice] = useState("latest");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { announce } = useToast();
  return <PageContainer className="py-10 sm:py-16">
    <h1 className="text-3xl font-semibold tracking-tight">Component preview</h1>
    <p className="mt-2 text-muted-foreground">Development only. Use Tab, arrow keys, and Escape to check controls.</p>
    <Divider className="my-8" />
    <div className="grid max-w-3xl gap-8">
      <section aria-labelledby="actions-title"><h2 id="actions-title" className="mb-3 text-lg font-semibold">Actions</h2><div className="flex flex-wrap gap-2">
        <Button onClick={() => announce("Status announcement")}>Primary</Button>
        <Button variant="secondary" onClick={() => announce("Secondary action completed")}>Secondary</Button>
        <Button variant="quiet">Quiet</Button>
        <Button variant="destructive" onClick={() => setConfirmOpen(true)}>Open confirmation</Button>
        <Button loading>Loading</Button><Button disabled>Disabled</Button>
      </div></section>
      <section aria-labelledby="fields-title" className="grid gap-4"><h2 id="fields-title" className="text-lg font-semibold">Fields</h2>
        <FormField label="Project title" hint="A short, clear title" required>{props => <Input {...props} placeholder="Enter a title" />}</FormField>
        <FormField label="Search" error="Enter a search term">{props => <SearchInput {...props} placeholder="Search projects..." />}</FormField>
        <FormField label="Sort order">{props => <Select {...props}><option value="latest">Latest</option><option value="oldest">Oldest</option></Select>}</FormField>
        <Checkbox label="Biology" description="Include Biology projects" />
        <Popover label="Sort menu" value={choice} onValueChange={setChoice} options={[{ value: "latest", label: "Latest" }, { value: "oldest", label: "Oldest" }, { value: "title", label: "Title A–Z" }]} />
      </section>
      <section aria-labelledby="states-title" className="grid gap-4"><h2 id="states-title" className="text-lg font-semibold">States</h2><div className="flex flex-wrap gap-2"><Badge>Neutral</Badge><StatusBadge status="published" /><StatusBadge status="changes_requested" /><StatusBadge status="rejected" /></div>
        <EmptyState title="Nothing here yet" description="Items will appear here when available." />
        <ErrorState title="Could not load" description="Please try again." onRetry={() => announce("Retry requested")} />
        <div role="status" aria-label="Loading preview" className="grid gap-2"><LoadingSkeleton className="h-28" /><LoadingSkeleton className="h-5 w-1/2" /></div>
      </section>
    </div>
    <ConfirmDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Confirm action" description="This preview does not change any saved data." confirmLabel="Confirm" destructive onConfirm={() => announce("Action confirmed")} />
  </PageContainer>;
}
