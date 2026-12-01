# Security policy

## Supported versions

The latest release on the `main` branch receives security fixes.

## Reporting a vulnerability

Please **do not** open a public issue for security problems.

Use GitHub's private vulnerability reporting: open the repository's **Security** tab and choose **Report a vulnerability**. Include the steps to reproduce, the affected version, and the impact you expect. You should get a reply within a week.

## Scope and design notes

Arabic Motion Kit runs locally and renders user-supplied props:

- Props are validated with Zod before rendering; unknown keys are rejected by the CLI.
- Local media referenced in props is copied into `public/.amk-media/` inside the project and served only to the local renderer.
- Remote media URLs in props (`https://…`) are fetched by the headless browser during rendering. Only render props files you trust, as you would only open web pages you trust.
- The kit makes no network requests of its own and sends no telemetry. Remotion's own licensing usage reporting only applies if you configure a Remotion license key.

## ثغرات أمنية

لا تفتح بلاغًا عامًا عن مشكلة أمنية. استخدم التبويب **Security** في المستودع ثم **Report a vulnerability**.
