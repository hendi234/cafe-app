<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Cafe App — POS & Admin</title>
    <link rel="icon" type="image/png" href="{{ asset('favicon.png') }}">
    @viteReactRefresh
    @vite(['resources/css/app.css', 'resources/js/app.jsx'])
</head>
<body class="bg-[#f5f5f7] text-[#1a1a1a]">
    <div id="root"></div>
</body>
</html>