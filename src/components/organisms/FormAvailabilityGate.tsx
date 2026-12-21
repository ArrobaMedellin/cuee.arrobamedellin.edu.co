'use client'

import { LockKeyhole } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiService } from '@/lib/api'
import {
	FormAvailability,
	formatColombiaDate,
	onFormClosed,
} from '@/lib/form-availability'

/** setTimeout cannot wait longer than ~24.8 days. */
const MAX_TIMEOUT_MS = 2_147_483_647

/**
 * Shows the form only while gestor says it is open. If the availability cannot
 * be read (network error), the form is shown: the API still rejects the
 * requests of a closed form, and a rejection brings up the closed page.
 */
export function FormAvailabilityGate({
	closedTitle = 'Este formulario se encuentra cerrado.',
	children,
}: {
	closedTitle?: string
	children: React.ReactNode
}) {
	const [availability, setAvailability] = useState<FormAvailability | null>(null)
	const [loaded, setLoaded] = useState(false)

	const load = useCallback(async () => {
		setAvailability(await apiService.getFormAvailability())
		setLoaded(true)
	}, [])

	useEffect(() => {
		void load()
		return onFormClosed(() => void load())
	}, [load])

	// Re-read when a scheduled opening or closing comes.
	const nextChange = availability?.isOpen ? availability.closesAt : availability?.opensAt
	useEffect(() => {
		if (!nextChange) return
		const wait = new Date(nextChange).getTime() - Date.now() + 1000
		if (wait > MAX_TIMEOUT_MS) return
		const timer = setTimeout(() => void load(), Math.max(wait, 0))
		return () => clearTimeout(timer)
	}, [nextChange, load])

	const isClosed = loaded && availability !== null && !availability.isOpen

	// A request rejected because the form closed leaves an error toast behind
	// the closed page; the page already explains it.
	useEffect(() => {
		if (isClosed) toast.dismiss()
	}, [isClosed])

	if (!loaded) {
		return (
			<div className='flex justify-center py-24' aria-busy='true'>
				<span className='h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent' />
			</div>
		)
	}

	if (!availability || availability.isOpen) return <>{children}</>

	return (
		<div className='flex flex-1 items-center justify-center py-12 px-4'>
			<div
				className='mx-auto max-w-lg w-full rounded-xl border bg-card p-10 shadow-lg text-center space-y-8'
				data-testid='form-closed'
			>
				<div className='flex justify-center'>
					<div className='relative'>
						<LockKeyhole
							className='h-20 w-20 text-primary animate-pulse'
							strokeWidth={1.5}
							aria-hidden='true'
						/>
						<span className='absolute -top-1 -right-1 flex h-4 w-4'>
							<span className='absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75' />
							<span className='relative inline-flex h-4 w-4 rounded-full bg-primary' />
						</span>
					</div>
				</div>

				<div className='space-y-3'>
					<h1 className='text-2xl font-bold text-foreground sm:text-3xl'>{closedTitle}</h1>
					{availability.message && (
						<p className='text-lg text-muted-foreground whitespace-pre-line'>
							{availability.message}
						</p>
					)}
					{availability.opensAt && (
						<p className='font-medium text-foreground'>
							Abre el {formatColombiaDate(availability.opensAt)} (hora de Colombia).
						</p>
					)}
				</div>

				<div className='flex justify-center gap-1.5' aria-hidden='true'>
					{[0, 1, 2].map((i) => (
						<span
							key={i}
							className='h-2.5 w-2.5 rounded-full bg-primary'
							style={{
								animation: 'form-closed-bounce 1.4s infinite ease-in-out both',
								animationDelay: `${i * 0.16}s`,
							}}
						/>
					))}
				</div>

				<style>{`
					@keyframes form-closed-bounce {
						0%, 80%, 100% { transform: scale(0); }
						40% { transform: scale(1); }
					}
				`}</style>
			</div>
		</div>
	)
}
