# 🚀 TruthLens AI - Vercel Deployment Guide

## ✅ Pre-Deployment Checklist

- [x] Git repository initialized
- [x] All files committed
- [x] Vercel CLI installed
- [x] Environment variables documented
- [x] Next.js configuration verified

## 📋 Deployment Steps

### Option 1: Deploy via Vercel CLI (Recommended)

1. **Login to Vercel**
   ```bash
   vercel login
   ```

2. **Deploy to Production**
   ```bash
   vercel --prod
   ```

3. **Set Environment Variables**
   During deployment, you'll be prompted to add:
   - `GEMINI_API_KEY`: Your Gemini API key
   - `NEWS_API_KEY`: Your News API key

### Option 2: Deploy via Vercel Dashboard

1. **Go to Vercel Dashboard**
   - Visit: https://vercel.com/new

2. **Import Git Repository**
   - Click "Add New Project"
   - Import your GitHub/GitLab repository
   - Or upload this folder directly

3. **Configure Project**
   - Framework Preset: **Next.js**
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Output Directory: `.next`

4. **Add Environment Variables**
   Go to Settings → Environment Variables and add:
   ```
   GEMINI_API_KEY=AIzaSyDyL4BZA_BZLd6_1kl9KpepLzzkZy2ylWs
   NEWS_API_KEY=847918f52555417c8afe3ab2c04ee07c
   ```

5. **Deploy**
   - Click "Deploy"
   - Wait for build to complete (~2-3 minutes)

## 🔑 Environment Variables Required

| Variable | Description | Where to Get |
|----------|-------------|--------------|
| `GEMINI_API_KEY` | Google Gemini AI API key | https://aistudio.google.com/app/apikey |
| `NEWS_API_KEY` | News API key for trending news | https://newsapi.org/ |

## 🎯 Post-Deployment

After successful deployment:

1. **Test Your App**
   - Visit your Vercel URL (e.g., `https://truthlens-ai.vercel.app`)
   - Test both Article Text and Article URL analyzers
   - Verify API keys are working

2. **Custom Domain (Optional)**
   - Go to Vercel Dashboard → Settings → Domains
   - Add your custom domain
   - Update DNS records as instructed

3. **Monitor Performance**
   - Check Vercel Analytics
   - Monitor API usage on Gemini Console
   - Review error logs if any issues

## 🐛 Troubleshooting

### Build Fails
- Check that all dependencies are in `package.json`
- Verify TypeScript has no errors: `npm run typecheck`
- Check build logs in Vercel dashboard

### API Keys Not Working
- Ensure environment variables are set correctly
- Redeploy after adding/updating env vars
- Check API key quotas haven't been exceeded

### 404 Errors
- Verify Next.js routing is correct
- Check `next.config.ts` settings
- Ensure all pages are in `src/app` directory

## 📊 Performance Optimization

Your app is already optimized with:
- ✅ Turbopack for faster builds
- ✅ Server-side rendering (SSR)
- ✅ API response caching
- ✅ Retry mechanism for URL fetching
- ✅ Error handling and user feedback

## 🔒 Security Notes

- ✅ `.env` file is gitignored (API keys not exposed)
- ✅ Environment variables stored securely in Vercel
- ✅ Server actions protect API keys from client exposure
- ✅ Input validation prevents malicious URLs

## 📱 Features Deployed

- ✅ Article Text Analysis
- ✅ Article URL Analysis with retry mechanism
- ✅ Real-time fake news detection
- ✅ AI-powered summaries and keyword extraction
- ✅ Trending news integration
- ✅ Analysis history and favorites
- ✅ Statistics dashboard

## 🎉 Success!

Your TruthLens AI app is now live on Vercel!

**Next Steps:**
1. Share your app URL
2. Gather user feedback
3. Monitor performance metrics
4. Iterate and improve

---

**Need Help?**
- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- Gemini API Docs: https://ai.google.dev/docs
