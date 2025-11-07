import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "Invalid email" }, { status: 400 });
    }

    const senderApiKey = process.env.SENDER_API_KEY;
    const senderListId = process.env.SENDER_LIST_ID;

    if (!senderApiKey || !senderListId) {
      console.error("Sender API credentials not configured");
      return NextResponse.json(
        { error: "Newsletter service not configured" },
        { status: 500 }
      );
    }

    const res = await fetch("https://api.sender.net/v2/subscribers", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${senderApiKey}`,
      },
      body: JSON.stringify({
        email,
        status: "active",
        lists: [senderListId],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("Sender API error:", text);
      return NextResponse.json(
        { error: "Failed to subscribe" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Unexpected error" },
      { status: 500 }
    );
  }
}

