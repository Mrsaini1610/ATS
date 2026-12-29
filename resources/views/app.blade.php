<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">


    <meta name="theme-color" content="#0c3da4">
    <meta name="msapplication-TileColor" content="#0c3da4">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">

@php
    $appName = config('app.name', 'ATS TECHNOLOGY PVT LTD');
    $pageTitle = $appName . ' - Direct Hiring & Verified Jobs in India';
    $pageDescription = 'Search & apply directly to 10,000+ verified job vacancies in India on ' . $appName . '. 100% free for job seekers, transparent salaries, verified companies, zero consultancy fees.';

    if (request()->is('admin/login*')) {
        $pageTitle = 'Sign In - ' . $appName . ' Admin';
        $pageDescription = 'Sign in to ' . $appName . ' Admin Recruitment & Staffing Management Portal.';
    } elseif (request()->is('admin/dashboard*')) {
        $pageTitle = 'Dashboard - ' . $appName . ' Admin';
    } elseif (request()->is('admin/jobs/create*')) {
        $pageTitle = 'Post a New Job - ' . $appName . ' Admin';
    } elseif (request()->is('admin/jobs*')) {
        $pageTitle = 'Job Posts & Moderation - ' . $appName . ' Admin';
    } elseif (request()->is('admin/applications*')) {
        $pageTitle = 'Candidate Applications - ' . $appName . ' Admin';
    } elseif (request()->is('admin/users*')) {
        $pageTitle = 'Registered Candidates - ' . $appName . ' Admin';
    } elseif (request()->is('admin/team*') || request()->is('admin/super/staff*')) {
        $pageTitle = 'Team & Staff Management - ' . $appName . ' Admin';
    } elseif (request()->is('admin/tasks*')) {
        $pageTitle = 'Task Management - ' . $appName . ' Admin';
    } elseif (request()->is('admin/interviews*')) {
        $pageTitle = 'Interview Scheduling - ' . $appName . ' Admin';
    } elseif (request()->is('admin/bulk*')) {
        $pageTitle = 'Bulk Notifications - ' . $appName . ' Admin';
    } elseif (request()->is('admin/companies*')) {
        $pageTitle = 'Registered Companies - ' . $appName . ' Admin';
    } elseif (request()->is('admin/categories*')) {
        $pageTitle = 'Job Categories - ' . $appName . ' Admin';
    } elseif (request()->is('admin/skills*')) {
        $pageTitle = 'Skill Management - ' . $appName . ' Admin';
    } elseif (request()->is('admin/permissions*')) {
        $pageTitle = 'Permission Management - ' . $appName . ' Admin';
    } elseif (request()->is('admin/profile*')) {
        $pageTitle = 'My Profile - ' . $appName . ' Admin';
    } elseif (request()->is('admin/notifications*')) {
        $pageTitle = 'Notifications - ' . $appName . ' Admin';
    } elseif (request()->is('admin*')) {
        $pageTitle = 'Dashboard - ' . $appName . ' Admin';
    } elseif (request()->is('jobs*') || request()->is('job-search*')) {
        $pageTitle = 'Search & Apply to Verified Jobs in India - ' . $appName;
    } elseif (request()->is('companies*')) {
        $pageTitle = 'Top Verified Hiring Companies in India - ' . $appName;
    } elseif (request()->is('categories*')) {
        $pageTitle = 'Browse Job Categories & Roles - ' . $appName;
    } elseif (request()->is('services*')) {
        $pageTitle = 'Our Recruitment Services - ' . $appName;
    } elseif (request()->is('about*')) {
        $pageTitle = 'About Us - ' . $appName;
    } elseif (request()->is('contact*')) {
        $pageTitle = 'Contact Us - ' . $appName;
    } elseif (request()->is('privacy*')) {
        $pageTitle = 'Privacy Policy - ' . $appName;
    } elseif (request()->is('terms*')) {
        $pageTitle = 'Terms & Conditions - ' . $appName;
    } elseif (request()->is('faq*')) {
        $pageTitle = 'Frequently Asked Questions - ' . $appName;
    } elseif (request()->is('cookies*')) {
        $pageTitle = 'Cookie Policy - ' . $appName;
    } elseif (request()->is('mobile-app*')) {
        $pageTitle = 'Download ' . $appName . ' Mobile App - Direct Jobs';
    }
@endphp
    <title inertia>{{ $pageTitle }}</title>

    <meta name="description" content="{{ $pageDescription }}">
    <meta name="keywords" content="ATS TECHNOLOGY PVT LTD, ATS Job Portal, Jobs in India, Direct Hiring, Verified Jobs, Jobs in Jaipur, Jobs in Delhi NCR, Jobs in Mumbai, Jobs in Bengaluru, Jobs in Pune, Freshers Jobs, Telecaller Jobs, Sales Jobs, IT Jobs, Work From Home Jobs, 100% Free Job Search">
    <meta name="author" content="ATS TECHNOLOGY PVT LTD">

    <!-- Search Engine Indexing & Crawling -->
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <meta name="googlebot" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">
    <link rel="canonical" href="{{ url()->current() }}">
    <link rel="alternate" hreflang="en-IN" href="{{ url()->current() }}">
    <link rel="alternate" hreflang="x-default" href="{{ url()->current() }}">
    <meta name="geo.region" content="IN">
    <meta name="geo.placename" content="India">

    <!-- Open Graph / WhatsApp / Facebook -->
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="{{ config('app.name', 'ATS TECHNOLOGY PVT LTD') }}">
    <meta property="og:url" content="{{ url()->current() }}">
    <meta property="og:title" content="{{ $pageTitle }}">
    <meta property="og:description" content="{{ $pageDescription }}">
    <meta property="og:image" content="{{ asset('images/og-banner.png?v=7') }}">
    <meta property="og:image:secure_url" content="{{ asset('images/og-banner.png?v=7') }}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="ATS TECHNOLOGY PVT LTD">

    <!-- Twitter / X -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $pageTitle }}">
    <meta name="twitter:description" content="{{ $pageDescription }}">
    <meta name="twitter:image" content="{{ asset('images/og-banner.png?v=7') }}">
    <meta name="twitter:image:alt" content="ATS TECHNOLOGY PVT LTD">

    <!-- Google Structured Data (JSON-LD) -->
    <!-- Google Structured Data (JSON-LD) -->
    <script type="application/ld+json">
    {!! json_encode([
        chr(64) . 'context' => 'https://schema.org',
        chr(64) . 'type' => 'WebSite',
        'name' => 'ATS TECHNOLOGY PVT LTD - Direct Hiring Job Portal',
        'alternateName' => ['ATS TECHNOLOGY PVT LTD', 'ATS Technology Hiring'],
        'url' => url('/'),
        'potentialAction' => [
            chr(64) . 'type' => 'SearchAction',
            'target' => [
                chr(64) . 'type' => 'EntryPoint',
                'urlTemplate' => url('/job-search') . '?q={search_term_string}'
            ],
            'query-input' => 'required name=search_term_string'
        ]
    ], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) !!}
    </script>
    <script type="application/ld+json">
    {!! json_encode([
        chr(64) . 'context' => 'https://schema.org',
        chr(64) . 'type' => 'Organization',
        'name' => 'ATS TECHNOLOGY PVT LTD',
        'legalName' => 'ATS TECHNOLOGY PVT LTD',
        'url' => url('/'),
        'logo' => asset('images/logo.png?v=7'),
        'description' => "India's premier direct hiring platform connecting verified candidates directly with top employers with zero consultancy charges.",
        'address' => [
            chr(64) . 'type' => 'PostalAddress',
            'addressCountry' => 'IN'
        ],
        'contactPoint' => [
            chr(64) . 'type' => 'ContactPoint',
            'contactType' => 'Customer Support',
            'email' => 'uniquetech.supt@gmail.com',
            'areaServed' => 'IN',
            'availableLanguage' => ['English', 'Hindi']
        ]
    ], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) !!}
    </script>

    <!-- Fonts -->
    <link rel="preconnect" href="https://fonts.bunny.net" crossorigin>
    <link rel="preload" href="https://fonts.bunny.net/figtree/files/figtree-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="https://fonts.bunny.net/figtree/files/figtree-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" as="style" href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap">
    <link rel="stylesheet" href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap" media="print" onload="this.media='all'">
    <noscript>
        <link rel="stylesheet" href="https://fonts.bunny.net/css?family=figtree:400,500,600&display=swap">
    </noscript>
    <link rel="icon" href="/images/fav_icon.png?v=7" type="image/png">
    <!-- Scripts -->
    @routes
    @viteReactRefresh
    @vite(['resources/js/app.jsx'])
    @inertiaHead
</head>

<body class="font-sans antialiased">
    @inertia

    <script>
        if (typeof toastr !== 'undefined') {
            @if (Session::has('success'))
                toastr.success("{{ Session::get('success') }}");
            @endif

            @if (Session::has('error'))
                toastr.error("{{ Session::get('error') }}");
            @endif

            @if (Session::has('warning'))
                toastr.warning("{{ Session::get('warning') }}");
            @endif

            @if (Session::has('info'))
                toastr.info("{{ Session::get('info') }}");
            @endif
        }
    </script>
    <script>
    window.__APP_SETTINGS = @json(\App\Models\SiteSetting::getAllSettings());
</script>

</body>

</html>
