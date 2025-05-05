/**
 * WordPress dependencies
 */
import { __ } from '@wordpress/i18n';
import { registerPlugin } from '@wordpress/plugins';
import { useSelect } from '@wordpress/data';
import {
	store as editorStore,
	PluginSidebar,
	PluginSidebarMoreMenuItem,
} from '@wordpress/editor';
import { PanelBody } from '@wordpress/components';
import { tool } from '@wordpress/icons';
import { store as coreStore } from '@wordpress/core-data';
import { useMemo, useRef, useEffect } from '@wordpress/element';

const EditorSettingsPanel = () => {
	// Get the current post type data - select only what we need
	const { postTypeData, isLoadingPostType } = useSelect( ( select ) => {
		const { getEntityRecords, isResolving } = select( coreStore );
		const { getCurrentPostType } = select( editorStore );

		const currentPostType = getCurrentPostType();
		const query = { slug: currentPostType };

		return {
			postTypeData:
				getEntityRecords( 'root', 'postType', query )?.[ 0 ] || null,
			isLoadingPostType: isResolving( 'getEntityRecords', [
				'root',
				'postType',
				query,
			] ),
		};
	}, [] );

	// Extract field groups with useMemo to avoid recomputing on every render
	const scf_field_groups = useMemo( () => {
		return postTypeData?.scf_field_groups || [];
	}, [ postTypeData ] );

	// Only log once when data is fully loaded
	const hasLoggedRef = useRef( false );
	useEffect( () => {
		// Only log once when data is available and loading is complete
		if ( postTypeData && ! isLoadingPostType && ! hasLoggedRef.current ) {
			console.log( 'Current Post Type Data:', scf_field_groups );
			hasLoggedRef.current = true;
		}
	}, [ postTypeData, isLoadingPostType, scf_field_groups ] );

	return (
		<>
			<PluginSidebarMoreMenuItem target="editor-settings-sidebar">
				{ __( 'Custom Fields & Template', 'scf-expanded' ) }
			</PluginSidebarMoreMenuItem>

			<PluginSidebar
				name="editor-settings-sidebar"
				title={ __( 'Custom Fields & Template', 'scf-expanded' ) }
			></PluginSidebar>
		</>
	);
};

if ( Boolean( window.acf.data.betaFeatures.editor_sidebar ) ) {
	registerPlugin( 'scf-editor-settings', {
		render: EditorSettingsPanel,
		icon: tool,
	} );
}
