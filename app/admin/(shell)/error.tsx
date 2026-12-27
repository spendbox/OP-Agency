"use client";
export default function Oops() { return <div className="card max-w-lg"><h1 className="text-2xl">This page didn’t load</h1><p className="mt-2">Your saved work is safe. Check your connection, then try again.</p><button className="btn mt-4" onClick={() => location.reload()}>Try again</button></div>; }
