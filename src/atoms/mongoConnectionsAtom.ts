import { localJsonStorage } from "@/lib/utils";
import { atom } from "jotai";
import { atomWithStorage } from "jotai/utils";

export type ConnectionType = "mongodb" | "dynamodb";

export type MongoConnection = {
  id: string;
  name: string;
  uri: string;
  type: ConnectionType;
};

export const mongoConnectionsAtom = atomWithStorage<MongoConnection[]>(
  "mongo-connections-v1",
  [],
  localJsonStorage
);

export type MongoConnectionToCollections = Record<string, string[]>;
export const mongoConnectionToCollectionsAtom =
  atom<MongoConnectionToCollections>({});
