import Head from "next/head";
import Page404Content from "@/container/404Content";

export default function NotFound() {
  return (
    <>
      <Head>
        <meta name="robots" content="noindex,follow" />
      </Head>
      <Page404Content />
    </>
  );
}
