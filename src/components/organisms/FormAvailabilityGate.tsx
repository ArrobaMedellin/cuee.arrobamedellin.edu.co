'use client'

import { useCallback, useEffect, useState } from 'react'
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
	closedTitle,
	children,
}: {
	closedTitle: string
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
				className='mx-auto max-w-lg w-full rounded-xl border bg-card p-10 shadow-lg text-center space-y-6'
				data-testid='form-closed'
			>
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
		</div>
	)
}
