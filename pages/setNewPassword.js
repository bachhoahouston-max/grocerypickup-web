import React, { useContext, useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useTranslation } from "react-i18next";
import Head from "next/head";
import { Api } from "@/services/service";
import { userContext } from "./_app";

const MIN_LENGTH = 8;

// Shown after signing in with a temporary password set by the store
const SetNewPassword = (props) => {
  const { t } = useTranslation();
  const router = useRouter();
  const [user, setUser] = useContext(userContext);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("token")) router.replace("/signIn");
  }, [router]);

  const signOut = () => {
    localStorage.removeItem("userDetail");
    localStorage.removeItem("token");
    setUser({});
    router.replace("/signIn");
  };

  const submit = (e) => {
    e.preventDefault();
    if (password.length < MIN_LENGTH) {
      props.toaster({ type: "error", message: t("Password must be at least 8 characters") });
      return;
    }
    if (password !== confirmPassword) {
      props.toaster({ type: "error", message: t("Passwords do not match") });
      return;
    }

    props.loader(true);
    Api("post", "setNewPassword", { password }, router).then(
      (res) => {
        props.loader(false);
        if (res?.status) {
          const updated = { ...user, mustChangePassword: false };
          localStorage.setItem("userDetail", JSON.stringify(updated));
          setUser(updated);
          props.toaster({ type: "success", message: t("Your password has been changed") });
          router.replace("/");
        } else {
          props.toaster({ type: "error", message: res?.data?.message || res?.message });
        }
      },
      (err) => {
        props.loader(false);
        props.toaster({ type: "error", message: err?.data?.message || err?.message });
      }
    );
  };

  const field = (label, value, onChange) => (
    <label className="block mb-5 text-gray-800 text-[16px]">
      {label}
      <input
        type={show ? "text" : "password"}
        autoComplete="new-password"
        className="mt-1 px-4 py-3 bg-white w-full border-[1px] border-black/25 rounded-xl outline-none text-black"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </label>
  );

  return (
    <>
      <Head>
        <title>Set a new password – Bachhoahouston</title>
        <meta name="robots" content="noindex" />
      </Head>
      <div className="flex justify-center items-center min-h-[600px] w-full px-3">
        <form onSubmit={submit} className="bg-white rounded-[22px] w-full max-w-md px-6 md:px-10 py-8 border-[1px] border-[#2E7D3240] shadow-lg">
          <h1 className="text-black text-[24px] font-bold mb-2">{t("Set a new password")}</h1>
          <p className="text-[#858080] text-[14px] mb-6">
            {t("You signed in with a temporary password. Create your own to continue.")}
          </p>

          {field(t("New password"), password, setPassword)}
          {field(t("Confirm password"), confirmPassword, setConfirmPassword)}

          <label className="flex items-center gap-2 text-sm text-gray-700 mb-6 cursor-pointer">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            {t("Show password")}
          </label>

          <button type="submit" className="w-full shadow-xl py-3 rounded-xl text-white font-semibold bg-custom-green cursor-pointer">
            {t("Save password")}
          </button>
          <button type="button" onClick={signOut} className="w-full mt-3 text-sm text-gray-600 hover:underline cursor-pointer">
            {t("Sign out")}
          </button>
        </form>
      </div>
    </>
  );
};

export default SetNewPassword;
