import type { Metadata } from "next";
import { RegisterScreen } from "../components/register/register-screen";

export const metadata: Metadata = {
  title: "Register as a Doctor | Speed 24/7 Doctor Portal",
  description:
    "Verify your mobile number and start Speed 24/7 doctor registration.",
};

export default function RegisterPage() {
  return <RegisterScreen />;
}