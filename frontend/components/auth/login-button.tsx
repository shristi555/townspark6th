import Link from "next/link";

import { Button } from "@/components/ui/button";

export function LoginButton() {
	return (
		<Button variant="ghost" asChild className="h-9 rounded-full px-4 font-semibold">
			<Link href="/login">Login</Link>
		</Button>
	);
}
