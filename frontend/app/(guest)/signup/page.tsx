/**
 * No need for extra page here as the layout is extracted to the layout
 * the navbar and all stays same for both login and signup pages,
 * so we can just use the layout and render the form directly
 *
 * We can make the form directly inside this page, but for now we will keep the form in a separate component
 *
 * @returns
 */
import { SignupForm } from "@/components/auth-pages/signup-form";

export default async function SignupPage() {
	return (
		<div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] bg-background">
			<div className="w-full max-w-md p-4">
				<SignupForm />
			</div>
		</div>
	);
}
