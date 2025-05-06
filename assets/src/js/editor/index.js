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
import { store as coreStore, useEntityProp } from '@wordpress/core-data';
import { useMemo, useRef, useEffect } from '@wordpress/element';
import { Dashicon } from '@wordpress/components';

const EditorSettingsPanel = () => {
	// Get post type data
	const { postTypeData, isLoadingPostType, currentPostType, currentPostId } =
		useSelect( ( select ) => {
			const { getPostType, isResolving } = select( coreStore );
			const { getCurrentPostType, getCurrentPostId } =
				select( editorStore );

			const currentPostType = getCurrentPostType();

			return {
				currentPostType,
				currentPostId: getCurrentPostId(),
				postTypeData: getPostType( currentPostType ),
				isLoadingPostType: isResolving( 'getPostType', [
					currentPostType,
				] ),
			};
		}, [] );

	// Get and set meta values for the current post
	const [ meta, setMeta ] = useEntityProp(
		'postType',
		currentPostType,
		'meta',
		currentPostId
	);

	const scf_field_groups = useMemo( () => {
		return postTypeData?.scf_field_groups || [];
	}, [ postTypeData ] );

	const hasLoggedRef = useRef( false );
	useEffect( () => {
		if ( postTypeData && ! isLoadingPostType && ! hasLoggedRef.current ) {
			hasLoggedRef.current = true;
		}
	}, [
		postTypeData,
		isLoadingPostType,
		scf_field_groups,
		currentPostType,
		meta,
	] );

	/**
	 * Handle field value changes
	 *
	 * @param {string} name The meta key to update
	 * @param {*} value The new value
	 */
	const handleFieldChange = ( name, value ) => {
		setMeta( {
			...meta,
			[ name ]: value,
		} );
	};

	/**
	 * Get meta value for a field with appropriate type conversion
	 *
	 * @param {string} name The meta key
	 * @param {string} type The field type
	 * @param {*} defaultValue Default value if meta is not set
	 * @returns {*} The meta value
	 */
	const getMetaValue = ( name, type, defaultValue = '' ) => {
		if ( ! meta || meta[ name ] === undefined ) {
			return defaultValue;
		}

		// Convert meta value based on field type
		switch ( type ) {
			case 'number':
				return Number( meta[ name ] );
			case 'checkbox':
				return Boolean( meta[ name ] );
			default:
				return meta[ name ];
		}
	};

	/**
	 * Render individual field based on field type
	 */
	const renderField = ( field, index ) => {
		const { type, name, label, description = [] } = field;
		const metaValue = getMetaValue( name, type );

		const fieldProps = {
			label,
			help: description,
			className: `scf-field scf-field-${ type }`,
			onChange: ( value ) => {
				handleFieldChange( name, value );
			},
			value: metaValue,
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
		};

		switch ( type ) {
			case 'text':
				return (
					<TextControl
						key={ `${ name }-${ index }` }
						{ ...fieldProps }
					/>
				);
			case 'textarea':
				return (
					<TextareaControl
						key={ `${ name }-${ index }` }
						{ ...fieldProps }
						rows={ 4 }
					/>
				);
			case 'number':
				return (
					<NumberControl
						key={ `${ name }-${ index }` }
						{ ...fieldProps }
					/>
				);
			case 'range':
				return (
					<RangeControl
						key={ `${ name }-${ index }` }
						initialPosition={ Number( metaValue ) || 50 }
						max={ 100 }
						min={ 0 }
						value={ Number( metaValue ) }
						onChange={ ( value ) =>
							handleFieldChange( name, value )
						}
						{ ...fieldProps }
					/>
				);
			case 'email':
				return (
					<TextControl
						key={ `${ name }-${ index }` }
						type="email"
						{ ...fieldProps }
					/>
				);
			case 'url':
				return (
					<TextControl
						key={ `${ name }-${ index }` }
						type="url"
						{ ...fieldProps }
					/>
				);
			case 'password':
				return (
					<TextControl
						key={ `${ name }-${ index }` }
						type="password"
						{ ...fieldProps }
					/>
				);
			default:
				return (
					<TextControl
						key={ `${ name }-${ index }` }
						{ ...fieldProps }
					/>
				);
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
		icon: <Dashicon icon="welcome-widgets-menus" />,
	} );
}
