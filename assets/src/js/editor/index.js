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
	// Get post data directly including field groups
	const { postData, isLoadingPost, currentPostType, currentPostId } =
		useSelect( ( select ) => {
			const {
				getCurrentPost,
				getCurrentPostType,
				getCurrentPostId,
				isResolving,
			} = select( editorStore );

			return {
				currentPostType: getCurrentPostType(),
				currentPostId: getCurrentPostId(),
				postData: getCurrentPost(),
				isLoadingPost:
					! getCurrentPost()?.id ||
					isResolving( 'getCurrentPost', [] ),
			};
		}, [] );

	// Only log once when data is loaded
	const hasLoggedRef = useRef( false );
	useEffect( () => {
		if ( postData && ! isLoadingPost && ! hasLoggedRef.current ) {
			console.log( 'postData', postData );
			hasLoggedRef.current = true;
		}
	}, [ postData, isLoadingPost ] );

	// Get and set meta values for the current post
	const [ meta, setMeta ] = useEntityProp(
		'postType',
		currentPostType,
		'meta',
		currentPostId
	);

	const scf_field_groups = useMemo( () => {
		return postData?.scf_field_groups || [];
	}, [ postData ] );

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
		const {
			type,
			name,
			label,
			description = [],
			key,
			value,
			prefix,
		} = field;

		// Use the field's value if available, otherwise fallback to meta
		const fieldValue =
			value !== undefined ? value : getMetaValue( name, type );

		// Format ACF-specific ID and name attributes
		const fieldId = `${ prefix }-${ key }`;
		const fieldName = `${ prefix }[${ key }]`;

		const fieldProps = {
			label,
			help: description,
			className: `scf-field scf-field-${ type }`,
			onChange: ( value ) => {
				handleFieldChange( name, value );
			},
			value: fieldValue,
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
			'data-key': key || '',
			'data-name': name || '',
			id: fieldId,
			name: fieldName,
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
						initialPosition={ Number( fieldValue ) || 50 }
						max={ 100 }
						min={ 0 }
						value={ Number( fieldValue ) }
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
						// For password fields, don't use the masked value from API
						value={ value === '********' ? '' : fieldValue }
						// Override onChange to prevent storing masked placeholder
						onChange={ ( newValue ) => {
							// Only update if user has entered something
							if ( newValue ) {
								handleFieldChange( name, newValue );
							}
						} }
						// Other props remain the same
						label={ fieldProps.label }
						help={ fieldProps.help }
						className={ fieldProps.className }
						__nextHasNoMarginBottom={
							fieldProps.__nextHasNoMarginBottom
						}
						__next40pxDefaultSize={
							fieldProps.__next40pxDefaultSize
						}
						data-key={ fieldProps[ 'data-key' ] }
						data-name={ fieldProps[ 'data-name' ] }
						id={ fieldProps.id }
						name={ fieldProps.name }
						placeholder="••••••••" // Use placeholder instead of value for masking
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
				{ isLoadingPost ? (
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
