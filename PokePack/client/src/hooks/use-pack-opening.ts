import { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import type { Card } from '@shared/schema';

interface PackOpeningState {
  isOpening: boolean;
  isRevealing: boolean;
  revealedCards: Card[];
  selectedPackId: string | null;
  dragProgress: number;
}

export function usePackOpening() {
  const [state, setState] = useState<PackOpeningState>({
    isOpening: false,
    isRevealing: false,
    revealedCards: [],
    selectedPackId: null,
    dragProgress: 0,
  });

  const queryClient = useQueryClient();

  const openPackMutation = useMutation({
    mutationFn: async (setId: string) => {
      const response = await apiRequest('POST', `/api/packs/${setId}/open`, {
        userId: 'default_user'
      });
      return response.json();
    },
    onSuccess: (data) => {
      setState(prev => ({
        ...prev,
        revealedCards: data.data,
        isRevealing: true,
        isOpening: false,
      }));
      
      // Invalidate collection queries
      queryClient.invalidateQueries({ queryKey: ['/api/collection'] });
      queryClient.invalidateQueries({ queryKey: ['/api/collection/stats'] });
    },
    onError: (error) => {
      console.error('Failed to open pack:', error);
      setState(prev => ({
        ...prev,
        isOpening: false,
      }));
    },
  });

  const selectPack = useCallback((packId: string) => {
    setState(prev => ({
      ...prev,
      selectedPackId: packId,
      isOpening: false,
      isRevealing: false,
      revealedCards: [],
      dragProgress: 0,
    }));
  }, []);

  const startDrag = useCallback(() => {
    setState(prev => ({ ...prev, dragProgress: 0 }));
  }, []);

  const updateDrag = useCallback((progress: number) => {
    setState(prev => ({ ...prev, dragProgress: Math.max(0, Math.min(1, progress)) }));
  }, []);

  const completeDrag = useCallback(() => {
    if (state.dragProgress >= 0.8 && state.selectedPackId) {
      setState(prev => ({ ...prev, isOpening: true }));
      openPackMutation.mutate(state.selectedPackId);
    } else {
      setState(prev => ({ ...prev, dragProgress: 0 }));
    }
  }, [state.dragProgress, state.selectedPackId, openPackMutation]);

  const resetPackOpening = useCallback(() => {
    setState({
      isOpening: false,
      isRevealing: false,
      revealedCards: [],
      selectedPackId: null,
      dragProgress: 0,
    });
  }, []);

  const openAnotherPack = useCallback(() => {
    setState(prev => ({
      isOpening: false,
      isRevealing: false,
      revealedCards: [],
      selectedPackId: prev.selectedPackId, // Keep the same pack selected
      dragProgress: 0,
    }));
  }, []);

  return {
    ...state,
    selectPack,
    startDrag,
    updateDrag,
    completeDrag,
    resetPackOpening,
    openAnotherPack,
    isLoading: openPackMutation.isPending,
    error: openPackMutation.error,
  };
}
