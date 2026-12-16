// import { Footer7 as Footer } from "@/components/footer7";
import { cn } from "@/lib/utils";


interface AppLayoutProps {
	children: React.ReactNode;
	contained?: boolean;
}

export function AppLayout({ children, contained = false }: AppLayoutProps) {
	return (
		<>
			<div className={cn("w-full flex flex-col justify-between min-h-screen pt-16")}>
				{contained ? (
					<main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
						{children}
					</main>
				) : (
					<main className="flex-1 w-full min-w-0">{children}</main>
				)}
			</div>
		</>
	);
}
