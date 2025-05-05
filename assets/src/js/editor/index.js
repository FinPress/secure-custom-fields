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
import {
	__experimentalNumberControl as NumberControl,
	PanelBody,
	RangeControl,
	TextareaControl,
	TextControl,
} from '@wordpress/components';
import { key, tool } from '@wordpress/icons';
import { store as coreStore, useEntityProp } from '@wordpress/core-data';
import { useMemo, useRef, useEffect } from '@wordpress/element';

const EditorSettingsPanel = () => {
	const { postTypeData, isLoadingPostType } = useSelect( ( select ) => {
		const { getPostType, isResolving } = select( coreStore );
		const { getCurrentPostType } = select( editorStore );

		const currentPostType = getCurrentPostType();

		return {
			postTypeData: getPostType( currentPostType ),
			isLoadingPostType: isResolving( 'getPostType', [
				currentPostType,
			] ),
		};
	}, [] );

	const scf_field_groups = useMemo( () => {
		return postTypeData?.scf_field_groups || [];
	}, [ postTypeData ] );

	const hasLoggedRef = useRef( false );
	useEffect( () => {
		if ( postTypeData && ! isLoadingPostType && ! hasLoggedRef.current ) {
			hasLoggedRef.current = true;
		}
	}, [ postTypeData, isLoadingPostType, scf_field_groups ] );
	/**
	 * Render individual field based on field type
	 */
	const renderField = ( field, index ) => {
		const { type, name, label, description = [] } = field;

		const fieldProps = {
			label,
			help: description,
			className: `scf-field scf-field-${ type }`,
			onChange: ( value ) => {
				console.log( value );
			},
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
			key: `${ name }-${ index }`,
		};

		switch ( type ) {
			case 'text':
				return <TextControl { ...fieldProps } />;
			case 'textarea':
				return <TextareaControl rows={ 4 } { ...fieldProps } />;
			case 'number':
				return <NumberControl { ...fieldProps } />;
			case 'range':
				return (
					<RangeControl
						initialPosition={ 50 }
						max={ 100 }
						min={ 0 }
						onBlur={ () => {} }
						onChange={ () => {} }
						onFocus={ () => {} }
						onMouseLeave={ () => {} }
						onMouseMove={ () => {} }
						{ ...fieldProps }
					/>
				);
			case 'email':
				return <TextControl type="email" { ...fieldProps } />;
			case 'url':
				return <TextControl type="url" { ...fieldProps } />;
			case 'password':
				return <TextControl type="password" { ...fieldProps } />;
			default:
				return <TextControl { ...fieldProps } />;
		}
	};

	return (
		<>
			<PluginSidebarMoreMenuItem target="editor-settings-sidebar">
				{ __( 'Custom Fields & Template', 'scf-expanded' ) }
			</PluginSidebarMoreMenuItem>

			<PluginSidebar
				name="editor-settings-sidebar"
				title={ __( 'Custom Fields & Template', 'scf-expanded' ) }
			>
				{ isLoadingPostType ? (
					<p>{ __( 'Loading field groups...', 'scf-expanded' ) }</p>
				) : scf_field_groups.length > 0 ? (
					scf_field_groups.map( ( group, groupIndex ) => (
						<PanelBody
							key={ `group-${ group.id || groupIndex }` }
							title={ group.title }
							initialOpen={ false }
						>
							{ group.fields &&
								group.fields.map( ( field, fieldIndex ) =>
									renderField( field, fieldIndex )
								) }
						</PanelBody>
					) )
				) : (
					<p>
						{ __(
							'No custom fields available for this post type.',
							'scf-expanded'
						) }
					</p>
				) }
			</PluginSidebar>
		</>
	);
};

if ( Boolean( window.acf.data.betaFeatures.editor_sidebar ) ) {
	registerPlugin( 'scf-editor-settings', {
		render: EditorSettingsPanel,
		icon: tool,
	} );
}
