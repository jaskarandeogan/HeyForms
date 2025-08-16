import axios from 'axios'

export interface OIDCUserInfo {
  openId: string
  user: {
    email?: string
    name: string
    avatar: string
    lang?: string
  }
}

export interface OIDCSocialLoginOptions {
  issuer: string
  authorizationURL: string
  tokenURL: string
  userInfoURL: string
  clientID: string
  clientSecret: string
  redirectUrl: string
  state?: string
  scope?: string
}

export function getOIDCLoginUrl(options: OIDCSocialLoginOptions): string {
  console.log('[consentkeys] oidcLoginUrl called with options:', options)

  const params = new URLSearchParams({
    client_id: options.clientID,
    response_type: 'code',
    redirect_uri: options.redirectUrl,
    scope: options.scope || 'openid profile email',
    state: options.state || ''
  })

  const url = `${options.authorizationURL}?${params.toString()}`
  console.log('[consentkeys] Generated OIDC URL:', url)

  return url
}

export async function oidcUserInfo(
  code: string,
  options: OIDCSocialLoginOptions
): Promise<OIDCUserInfo> {
  console.log('[consentkeys] oidcUserInfo called with:', { code, options })

  // Exchange code for token
  const tokenParams = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: options.redirectUrl,
    client_id: options.clientID,
    client_secret: options.clientSecret
  })

  console.log('[consentkeys] Token exchange request:', {
    url: options.tokenURL,
    params: tokenParams.toString(),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  })

  const tokenRes = await axios.post(options.tokenURL, tokenParams, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  })
  const { access_token } = tokenRes.data

  // Fetch user info
  const userInfoRes = await axios.get(options.userInfoURL, {
    headers: { Authorization: `Bearer ${access_token}` }
  })
  const userInfo = userInfoRes.data

  return {
    openId: userInfo.sub,
    user: {
      email: userInfo.email?.toLowerCase?.() || '',
      name: userInfo.name || userInfo.email?.split?.('@')[0] || '',
      avatar: userInfo.picture || '',
      lang: userInfo.locale || 'en'
    }
  }
}
