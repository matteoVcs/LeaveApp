export default function Unauthorized() {
  return (
    <div className="flex h-screen flex-col items-center justify-center bg-zinc-50 text-center">
      <h1 className="text-4xl font-bold text-zinc-900">403 - Unauthorized</h1>
      <p className="mt-4 text-zinc-500">You do not have the required permissions to access this page.</p>
      <a href="/dashboard" className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-white font-semibold">
        Back to Dashboard
      </a>
    </div>
  )
}