import GoogleColoredIcon from "@icons/google";

import { Button } from "@/components/ui/button";

interface LoginWithGoogleButtonProps {
	isLoading: boolean;
	handleLoginWithGoogle: () => void;
}

export function LoginWithGoogleButton({
	isLoading,
	handleLoginWithGoogle,
}: LoginWithGoogleButtonProps) {
	return (
		<Button
			variant="outline"
			type="button"
			className="w-full cursor-pointer"
			disabled={isLoading}
			aria-busy={isLoading}
			onClick={handleLoginWithGoogle}>
			<GoogleColoredIcon aria-hidden="true" />
			<span>Login with Google</span>
		</Button>
	);
}
