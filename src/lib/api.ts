import { NextResponse } from "next/server";
import { getSessionContext } from "./auth";

export async function requireAuth() {
  const session = await getSessionContext();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Sesi berakhir atau belum login. Silakan login kembali." },
        { status: 401 }
      ),
    };
  }
  return { session, errorResponse: null };
}

export function jsonError(message: string, status: number = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function serializeDecimals<T>(data: T): T {
  return JSON.parse(
    JSON.stringify(data, (_key, value) => {
      if (value && typeof value === "object" && value.constructor?.name === "Decimal") {
        return Number(value.toString());
      }
      if (typeof value === "bigint") {
        return Number(value);
      }
      return value;
    })
  );
}
