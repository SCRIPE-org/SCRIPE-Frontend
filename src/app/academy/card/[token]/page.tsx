"use client";

import { useParams } from "@core/routing/navigation";
import { PublicAthleteCardView } from "@modules/academy/athletes";

export default function PublicAthleteCardPage() {
  const params = useParams();
  const token =
    typeof params?.token === "string"
      ? params.token
      : Array.isArray(params?.token)
        ? params.token[0]
        : "";

  return <PublicAthleteCardView token={token} />;
}
