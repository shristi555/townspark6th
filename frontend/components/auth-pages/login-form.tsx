"use client";

import { decodeEdenError } from "@api/client";
import { zLoginBody } from "@api/generated/zod.gen";
import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@providers/auth-provider";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import { FormProvider, useForm } from "react-hook-form";

import TextInput from "@/components/inputs/text-input";
import { Button } from "@/components/ui/button";
import { AuthService } from "@/lib/auth/auth_service";
import { BACKEND_URL } from "@/lib/const";
import { cn } from "@/lib/utils";

import PasswordInput from "../inputs/password-input";

export function LoginForm({ className, ...props }: React.ComponentProps<"form">) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const { refreshUser } = useAuth();

	const form = useForm<LoginBody>({
		resolver: zodResolver(zLoginBody),
		defaultValues: {
			email: "",
			password: "",
			rememberMe: true,
		},
	});

	const { execute, isPending } = useEdenForm({
		form: form,
		onSubmit: async (data) => {
			const { data: resData, error } = await AuthService.login(data);

			return {
				data: resData,
				error: decodeEdenError(error),
			};
		},
		onSuccess: async () => {
			await refreshUser();
			const rawRedirect = searchParams.get("redirect");
			const redirectUrl =
				rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
					? rawRedirect
					: "/destinations";
			router.replace(redirectUrl);
			router.refresh();
		},
		label: "LoginForm",
	});

	const rootErrorMessage =
		form.formState.errors.root?.serverError?.message ?? form.formState.errors.root?.message;

	const handleLoginWithGoogle = () => {
		if (BACKEND_URL) {
			window.location.href = AuthService.getGoogleLoginUrl();
		} else {
			form.setError("root", {
				message: "Google authentication is currently unavailable.",
			});
		}
	};

	return (
		<FormProvider {...form}>
			<form
				className={cn("flex flex-col gap-6", className)}
				onSubmit={execute}
				noValidate
				{...props}>
				<div className="flex flex-col gap-4">
					<div className="flex flex-col items-center gap-1 text-center mb-2">
						<h1 className="text-2xl font-bold tracking-tight select-none">
							Login to your account
						</h1>
						<p className="text-sm text-balance text-muted-foreground select-none">
							Enter your email below to login to your account
						</p>
					</div>

					{rootErrorMessage && (
						<div className="p-4 rounded-2xl bg-destructive/10 text-destructive text-sm font-semibold border border-destructive/20 select-none animate-in fade-in slide-in-from-top-2 duration-200">
							{rootErrorMessage}
						</div>
					)}

					<TextInput
						name="email"
						label="Email"
						placeholder="m@example.com"
						control={form.control}
					/>

					<div className="flex flex-col gap-1">
						<div className="flex items-center justify-end px-1">
							<Link
								href="/forgot-password"
								className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors underline-offset-4 hover:underline">
								Forgot your password?
							</Link>
						</div>
						<PasswordInput name="password" label="Password" control={form.control} />
					</div>

					<Button
						type="submit"
						disabled={isPending}
						className="w-full cursor-pointer h-12 mt-2 rounded-xl text-base font-bold">
						{isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Login"}
					</Button>

					<div className="relative my-4">
						<div className="absolute inset-0 flex items-center">
							<span className="w-full border-t border-border" />
						</div>
						<div className="relative flex justify-center text-xs uppercase">
							<span className="bg-card px-2 text-muted-foreground select-none">
								Or continue with
							</span>
						</div>
					</div>

					<Button
						type="button"
						variant="outline"
						disabled={isPending}
						onClick={handleLoginWithGoogle}
						className="w-full cursor-pointer h-12 rounded-xl text-base font-semibold">
						<svg
							className="mr-2 h-4 w-4"
							aria-hidden="true"
							focusable="false"
							data-prefix="fab"
							data-icon="google"
							role="img"
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 488 512">
							<path
								fill="currentColor"
								d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
						</svg>
						Google
					</Button>

					<p className="text-center mt-2 text-sm text-muted-foreground select-none">
						Don&apos;t have an account?{" "}
						<Link
							href="/signup"
							className="underline underline-offset-4 font-semibold hover:text-primary transition-colors">
							Sign up
						</Link>
					</p>
				</div>
			</form>
		</FormProvider>
	);
}
