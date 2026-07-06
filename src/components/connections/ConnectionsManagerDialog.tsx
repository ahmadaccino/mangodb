"use client";

import { useAtom } from "jotai/react";
import { Pencil, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import {
  mongoConnectionsAtom,
  type ConnectionType,
  type MongoConnection,
} from "@/atoms/mongoConnectionsAtom";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

type ConnectionsManagerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const CONNECTION_TYPE_LABELS: Record<ConnectionType, string> = {
  mongodb: "MongoDB",
  dynamodb: "DynamoDB",
};

export function ConnectionsManagerDialog({
  open,
  onOpenChange,
}: ConnectionsManagerDialogProps) {
  const [connections, setConnections] = useAtom(mongoConnectionsAtom);

  const [editing, setEditing] = useState<MongoConnection | null>(null);
  const [name, setName] = useState("");
  const [uri, setUri] = useState("");
  const [type, setType] = useState<ConnectionType>("mongodb");

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setUri(editing.uri);
      setType(editing.type ?? "mongodb");
    } else {
      setName("");
      setUri("");
      setType("mongodb");
    }
  }, [editing]);

  const isValid = useMemo(
    () => name.trim().length > 0 && uri.trim().length > 0,
    [name, uri]
  );

  function handleSave() {
    if (!isValid) return;
    if (editing) {
      setConnections(
        connections.map((c) =>
          c.id === editing.id
            ? { ...c, name: name.trim(), uri: uri.trim(), type }
            : c
        )
      );
      setEditing(null);
    } else {
      const id = crypto.randomUUID();
      const newConn: MongoConnection = {
        id,
        name: name.trim(),
        uri: uri.trim(),
        type,
      };
      setConnections([...connections, newConn]);
    }
    setName("");
    setUri("");
    setType("mongodb");
  }

  function handleCancel() {
    setEditing(null);
    setName("");
    setUri("");
    setType("mongodb");
  }

  function handleDelete(id: string) {
    setConnections(connections.filter((c) => c.id !== id));
    if (editing?.id === id) setEditing(null);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Manage Connections</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto space-y-6 min-h-0">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="conn-type">Type</Label>
              <div className="flex gap-2">
                {(Object.keys(CONNECTION_TYPE_LABELS) as ConnectionType[]).map(
                  (t) => (
                    <Button
                      key={t}
                      variant={type === t ? "default" : "outline"}
                      size="sm"
                      onClick={() => setType(t)}
                      type="button"
                    >
                      {CONNECTION_TYPE_LABELS[t]}
                    </Button>
                  )
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="conn-name">Connection Name</Label>
              <Input
                id="conn-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Local Test"
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="conn-uri">
                {type === "dynamodb" ? "Endpoint URL" : "Connection URI"}
              </Label>
              <Input
                id="conn-uri"
                value={uri}
                onChange={(e) => setUri(e.target.value)}
                placeholder={
                  type === "dynamodb"
                    ? "http://localhost:4566"
                    : "mongodb://localhost:27017/db"
                }
                className="w-full break-all"
              />
            </div>
            {editing && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                className="w-full"
              >
                <X className="size-4" />
                Cancel editing
              </Button>
            )}
          </div>
          <Separator />
          <div className="space-y-3">
            <div className="text-sm font-medium">Existing Connections</div>
            {connections.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4 text-center">
                No connections yet. Add one above to get started.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {connections.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                      editing?.id === c.id
                        ? "border-primary bg-primary/5"
                        : "hover:bg-accent/50"
                    }`}
                  >
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{c.name}</span>
                        <span className="text-[10px] uppercase tracking-wider bg-muted text-muted-foreground px-1.5 py-0.5 rounded">
                          {c.type ?? "mongodb"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground break-all">
                        {c.uri}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setEditing(c)}
                        className="h-8 w-8"
                      >
                        <Pencil className="size-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(c.id)}
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          {editing ? (
            <Button onClick={handleSave} disabled={!isValid}>
              Save changes
            </Button>
          ) : (
            <Button onClick={handleSave} disabled={!isValid}>
              Add connection
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
