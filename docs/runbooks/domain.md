# Domain

watchface.cloud is served by GitLab Pages. Its DNS is at Cloudflare. The values below are from [GitLab's documentation](https://docs.gitlab.com/user/project/pages/custom_domains_ssl_tls_certification/), read on 2026-12-31.

## Connect it

1. In the GitLab project, **Deploy > Pages > Add domain**: `watchface.cloud`, with automatic certificates on. GitLab shows a verification code.
2. In Cloudflare, add these records. All must be **DNS only** (a grey cloud). Behind Cloudflare's proxy, GitLab may not be able to get or renew the certificate.

   | Type | Name | Value |
   |---|---|---|
   | `A` | `@` | `35.185.44.232` |
   | `AAAA` | `@` | `2600:1901:0:7b8a::` |
   | `TXT` | `_gitlab-pages-verification-code` | `gitlab-pages-verification-code=…`, from step 1 |

3. Back in GitLab, edit the domain and choose **Retry verification**. GitLab removes a domain that stays unverified for 7 days.
4. Wait for the certificate, usually some minutes, then turn on **Force HTTPS** in the Pages settings.

Leave the `TXT` record in place: GitLab checks it again from time to time.

## Check it

```sh
dig +short watchface.cloud
curl -sI https://watchface.cloud | head -1
curl -sI https://watchface.cloud/fonts/inter.ttf | head -1
```

Expect GitLab's address, then `200` twice.

## Before moving to another address

People's faces are kept by their browser for this address. At a new one they start empty. A move needs a notice well ahead, telling people to save their design files, and a page left at the old address.
