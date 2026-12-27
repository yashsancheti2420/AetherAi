"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import styles from "./hero.module.css";

function isPhoneInDesktopMode(): boolean {
  if (typeof window === "undefined") return false;
  const w = window.innerWidth || document.documentElement.clientWidth || 0;
  const h = window.innerHeight || 0;
  if (w <= 760 || h <= w) return false;
  const ua = navigator.userAgent || "";
  const mobileUa = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const coarseNoHover =
    window.matchMedia("(pointer: coarse)").matches &&
    window.matchMedia("(hover: none)").matches;
  return mobileUa || coarseNoHover;
}

export default function RibbonHero() {
  const [desktopSpoofPhone, setDesktopSpoofPhone] = useState(false);

  useEffect(() => {
    const coarseMq = window.matchMedia("(pointer: coarse)");
    const sync = () => setDesktopSpoofPhone(isPhoneInDesktopMode());
    sync();
    coarseMq.addEventListener("change", sync);
    window.addEventListener("resize", sync);
    window.addEventListener("orientationchange", sync);
    return () => {
      coarseMq.removeEventListener("change", sync);
      window.removeEventListener("resize", sync);
      window.removeEventListener("orientationchange", sync);
    };
  }, []);

  return (
    <div
      className={`${styles.staticRoot} ${
        desktopSpoofPhone ? styles.desktopSpoofPhone : ""
      }`}
    >
      <section className={styles.staticStage}>
        <div className={styles.glow} />
        <div className={styles.cross}>
          <i>+</i>
        </div>

        <header className={styles.staticTop}>
          <Link href="/" className={styles.logo}>
            <img
              src="/aether-mark.png"
              alt="AETHER AI"
              loading="eager"
              decoding="sync"
            />
            AETHER
          </Link>
          <Link href="/student/register" className={styles.staticStartLink}>
            START LEARNING &nbsp;→
          </Link>
        </header>

        <div className={styles.staticCenter}>
          <h1 className={styles.staticHl} aria-label="Learn anything, forget nothing">
            <span>LEARN ANYTHING</span>
            <span>FORGET NOTHING</span>
          </h1>
          <p className={styles.staticCap}>
            A learning system that remembers what you know.
          </p>
          <nav className={styles.staticLogins} aria-label="Portal logins">
            <Link
              href="/student/login"
              className={`${styles.loginPill} ${styles.loginPillPrimary}`}
            >
              <i />
              STUDENT<span className={styles.loginSuffix}> LOGIN</span>
            </Link>
            <Link href="/teacher/login" className={styles.loginPill}>
              <i />
              TEACHER<span className={styles.loginSuffix}> LOGIN</span>
            </Link>
            <Link href="/admin/login" className={styles.loginPill}>
              <i />
              ADMIN<span className={styles.loginSuffix}> LOGIN</span>
            </Link>
          </nav>
        </div>

        <footer className={styles.staticBot}>
          <p>
            Autonomous educational operating system mapping prerequisites, diagnosing misconceptions, and adapting every revision.
          </p>
          <div className={styles.mid}>
            LEARN<s>/</s>PRACTISE<s>/</s>REVISE<s>/</s>TEACH
          </div>
          <Link href="/student/login" className={styles.r}>
            VIEW DEMO
          </Link>
        </footer>
      </section>
    </div>
  );
}
