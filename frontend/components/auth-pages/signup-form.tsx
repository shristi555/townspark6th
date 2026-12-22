"use client";

import { AuthService } from "@/lib/auth/auth_service";
import { decodeEdenError } from "@api/client";
import { zSignupBody } from "@api/generated/zod.gen";
import { useEdenForm } from "@api/hooks/use-eden-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@providers/auth-provider";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";

import TextInput from "@/components/inputs/text-input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { ImagePicker } from "../inputs/image-picker";
import PasswordInput from "../inputs/password-input";

export function SignupForm({ className, ...props }: React.ComponentProps<"form">) {
	const router = useRouter();

	const auth = useAuth();

	const form = useForm<SignupBody>({
		resolver: zodResolver(zSignupBody),
		defaultValues: {
			name: "",
			email: "",
			password: "",
			image: undefined,
		},
	});

	const { execute, isPending } = useEdenForm({
		form: form,
		onSubmit: async (data) => {
			const payload: SignupBody = {
				...data,
				image: data.image instanceof File ? data.image : undefined,
			};
			const { data: res, error } = await AuthService.signup(payload);
			return {
				data: res ?? null,
				error: decodeEdenError(error),
			};
		},
		onSuccess: async () => {
			toast.success("Account created successfully!");
			await auth.refreshUser();
			// send to the verify route
			router.replace("/verify-email");
			router.refresh();
		},
		label: "SignupForm",
	});

	const rootErrorMessage =
		form.formState.errors.root?.serverError?.message ?? form.formState.errors.root?.message;

	return (
		<FormProvider {...form}>
			<form
				className={cn("flex flex-col gap-8 max-w-xl mx-auto w-full", className)}
				onSubmit={execute}
				noValidate
				{...props}>
				<div className="flex flex-col gap-2 text-center select-none mb-2">
					<h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-zinc-600 dark:to-zinc-300 bg-clip-text text-transparent">
						Create your profile
					</h1>
					<p className="text-sm text-muted-foreground leading-relaxed"></p>
				</div>

				{rootErrorMessage && (
					<div className="p-4 rounded-2xl bg-destructive/10 text-destructive text-sm font-semibold border border-destructive/20 select-none animate-in fade-in slide-in-from-top-2 duration-200">
						{rootErrorMessage}
					</div>
				)}

				<div className="flex flex-col gap-6">
					<ImagePicker
						name="image"
						control={form.control}
						label="Profile Picture"
						description="Upload a profile picture (JPG, PNG, WEBP, GIF, AVIF, or HEIC)."
					/>

					<div className="gap-6">
						<TextInput
							name="name"
							control={form.control}
							label="Full Name"
							placeholder="John Doe"
						/>
						{/* <TextInput
							name="username"
							control={form.control}
							label="Username"
							placeholder="johndoe123"
						/> */}
					</div>

					<TextInput
						name="email"
						control={form.control}
						label="Email"
						placeholder="john@example.com"
					/>

					<PasswordInput
						name="password"
						control={form.control}
						label="Password"
						placeholder="Create a strong password"
						description="Must be at least 8 characters long."
					/>

					<div className="flex flex-col gap-4 mt-4">
						<Button
							type="submit"
							disabled={isPending}
							className="w-full h-14 rounded-2xl text-base font-extrabold cursor-pointer">
							{isPending ? (
								<Loader2 className="mr-2 h-5 w-5 animate-spin" />
							) : (
								"Create Account"
							)}
						</Button>

						<p className="text-center text-sm text-muted-foreground select-none">
							Already have an account?{" "}
							<Link
								href="/login"
								className="underline underline-offset-4 font-semibold hover:text-primary transition-colors">
								Login
							</Link>
						</p>
					</div>
				</div>
			</form>
		</FormProvider>
	);
}
