"use client";

import { useParams } from "next/navigation";
import { Mesa } from "@/components/mesa";

export default function PaginaPartida() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  if (!id) return null;
  return <Mesa id={id} />;
}
